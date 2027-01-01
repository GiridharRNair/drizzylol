"use client";

import {
    createContext,
    use,
    useCallback,
    useEffect,
    useRef,
    useState,
    type Dispatch,
    type RefObject,
    type SetStateAction,
} from "react";
import { IMAGE_SIZES, sized } from "@/lib/image";
import { shuffle } from "@/lib/shuffle";
import type { Collection } from "@/models/collection";
import type { QueuedSong } from "@/models/queued-song";
import type { RepeatMode } from "@/models/repeat-mode";
import type { Track } from "@/models/track";

const SEEK_STEP_SECONDS = 5;
const RESTART_AFTER_SECONDS = 3;
// Base UI's sliders focus a hidden range input, which isn't something you type in.
const SLIDER = 'input[type="range"]';
const NEXT_REPEAT_MODE: Record<RepeatMode, RepeatMode> = {
    off: "all",
    all: "one",
    one: "off",
};

type CollectionQueue = {
    collection: Collection;
    order: Track[];
    index: number;
};

function queueFrom(
    collection: Collection,
    song: Track,
    shuffled: boolean,
): CollectionQueue {
    const { tracks } = collection;
    if (!shuffled)
        return { collection, order: tracks, index: tracks.indexOf(song) };
    const rest = tracks.filter((other) => other !== song);
    return { collection, order: [song, ...shuffle(rest)], index: 0 };
}

// What is left of the collection, going around once more if it repeats.
function songsAfter(
    { order, index }: CollectionQueue,
    wraps: boolean,
): Track[] {
    const rest = order.slice(index + 1);
    return wraps ? [...rest, ...order.slice(0, index + 1)] : rest;
}

function withSongsAfter(
    { collection, order, index }: CollectionQueue,
    songs: Track[],
    wraps: boolean,
): CollectionQueue {
    const unplayed = order.slice(index + 1);
    const end = songs.findLastIndex((song) => unplayed.includes(song)) + 1;
    const before = wraps ? songs.slice(end) : order.slice(0, index);
    return {
        collection,
        order: [...before, order[index], ...songs.slice(0, end)],
        index: before.length,
    };
}

// The current song and the order of the songs after it stay as they are. Only handles added
// songs so far, which go last.
function withTracks(
    { collection, order, index }: CollectionQueue,
    tracks: Track[],
): CollectionQueue {
    const known = new Set(collection.tracks.map((track) => track.id));
    const added = tracks.filter((track) => !known.has(track.id));
    return {
        collection: { ...collection, tracks },
        order: [...order, ...added],
        index,
    };
}

type Player = {
    track: Track | null;
    collection: Collection | null;
    // Changes the songs of a collection, if it is the one being played.
    updateTracks: (
        collectionId: string,
        change: (tracks: Track[]) => Track[],
    ) => void;
    // Songs added with "Add to queue", which play before the remaining ones.
    queued: QueuedSong[];
    setQueued: Dispatch<SetStateAction<QueuedSong[]>>;
    remaining: Track[];
    reorderRemaining: (songs: Track[]) => void;
    playing: boolean;
    audioRef: RefObject<HTMLAudioElement | null>;
    play: (track: Track, collection: Collection) => void;
    playAll: (collection: Collection) => void;
    addToQueue: (track: Track, collection: Collection) => void;
    toggle: () => void;
    shuffled: boolean;
    toggleShuffle: () => void;
    repeat: RepeatMode;
    cycleRepeat: () => void;
    isLast: boolean;
    hasNext: boolean;
    next: () => void;
    previous: () => void;
    seekBy: (seconds: number) => void;
};

const PlayerContext = createContext<Player | null>(null);

export function usePlayer(): Player {
    const player = use(PlayerContext);
    if (!player)
        throw new Error("usePlayer must be used inside PlayerProvider");
    return player;
}

function isTyping(target: EventTarget | null): boolean {
    return (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
            target.closest(`input:not(${SLIDER}), textarea, select`) !== null)
    );
}

// An open menu uses Space and the arrow keys itself.
function inMenu(target: EventTarget | null): boolean {
    return (
        target instanceof HTMLElement &&
        target.closest('[role="menu"]') !== null
    );
}

// Arrow keys still move a focused slider (seek or volume) instead of seeking twice.
function ownsArrowKeys(target: EventTarget | null): boolean {
    return target instanceof HTMLElement && target.closest(SLIDER) !== null;
}

export function PlayerProvider({ children }: { children: React.ReactNode }) {
    const audioRef = useRef<HTMLAudioElement>(null);
    const [collectionQueue, setCollectionQueue] =
        useState<CollectionQueue | null>(null);
    const [queued, setQueued] = useState<QueuedSong[]>([]);
    const nextQueuedId = useRef(0);
    // The queued song that is playing. The collection keeps its place meanwhile.
    const [queuedTrack, setQueuedTrack] = useState<Track | null>(null);
    const [shuffled, setShuffled] = useState(false);
    const [repeat, setRepeat] = useState<RepeatMode>("off");
    const [playing, setPlaying] = useState(false);

    const track =
        queuedTrack ??
        (collectionQueue && collectionQueue.order[collectionQueue.index]);
    const collection = collectionQueue && collectionQueue.collection;
    const isLast =
        collectionQueue !== null &&
        collectionQueue.index === collectionQueue.order.length - 1;
    // Repeat one wraps around too, so skipping always leads to another song.
    const wraps = repeat !== "off";
    const remaining = collectionQueue ? songsAfter(collectionQueue, wraps) : [];
    const hasNext = queued.length > 0 || remaining.length > 0;

    const toggle = useCallback(() => {
        const audio = audioRef.current;
        if (!audio?.src) return;
        // After a failed load, play() keeps failing until the file is requested again.
        if (audio.error) audio.load();
        if (audio.paused) audio.play().catch(() => {});
        else audio.pause();
    }, []);

    const seekBy = useCallback((seconds: number) => {
        const audio = audioRef.current;
        if (!audio?.src) return;
        const end = Number.isFinite(audio.duration) ? audio.duration : Infinity;
        audio.currentTime = Math.min(
            end,
            Math.max(0, audio.currentTime + seconds),
        );
    }, []);

    const load = useCallback((song: Track) => {
        const audio = audioRef.current;
        if (!audio) return;
        // Started inside the click handler so mobile browsers count it as user-initiated.
        audio.src = song.stream;
        audio.play().catch(() => {});
    }, []);

    const start = useCallback(
        (queue: CollectionQueue) => {
            load(queue.order[queue.index]);
            setCollectionQueue(queue);
            setQueuedTrack(null);
        },
        [load],
    );

    const startQueued = useCallback(
        ([{ track }, ...rest]: QueuedSong[]) => {
            load(track);
            setQueuedTrack(track);
            setQueued(rest);
        },
        [load],
    );

    const play = useCallback(
        (song: Track, collection: Collection) => {
            if (track?.id === song.id) toggle();
            else start(queueFrom(collection, song, shuffled));
        },
        [track, shuffled, toggle, start],
    );

    const playAll = useCallback(
        (collection: Collection) => {
            const { tracks } = collection;
            const order = shuffled ? shuffle(tracks) : tracks;
            start({ collection, order, index: 0 });
        },
        [shuffled, start],
    );

    const addToQueue = useCallback(
        (song: Track, collection: Collection) => {
            if (!track) return play(song, collection);
            const id = String(nextQueuedId.current++);
            const songs = [...queued, { id, track: song }];
            // Playback has run out, so there is no current song to wait for.
            if (audioRef.current?.ended) startQueued(songs);
            else setQueued(songs);
        },
        [track, queued, play, startQueued],
    );

    const reorderRemaining = useCallback(
        (songs: Track[]) => {
            if (!collectionQueue) return;
            setCollectionQueue(withSongsAfter(collectionQueue, songs, wraps));
        },
        [collectionQueue, wraps],
    );

    const updateTracks = useCallback<Player["updateTracks"]>(
        (collectionId, change) =>
            setCollectionQueue((queue) =>
                queue?.collection.id === collectionId
                    ? withTracks(queue, change(queue.collection.tracks))
                    : queue,
            ),
        [],
    );

    const toggleShuffle = useCallback(() => {
        setShuffled(!shuffled);
        if (!collectionQueue) return;
        const { collection, order, index } = collectionQueue;
        setCollectionQueue(queueFrom(collection, order[index], !shuffled));
    }, [shuffled, collectionQueue]);

    const cycleRepeat = useCallback(
        () => setRepeat((mode) => NEXT_REPEAT_MODE[mode]),
        [],
    );

    const next = useCallback(() => {
        if (queued.length > 0) return startQueued(queued);
        if (!collectionQueue || !hasNext) return;
        const { order, index } = collectionQueue;
        start({ ...collectionQueue, index: (index + 1) % order.length });
    }, [queued, collectionQueue, hasNext, start, startQueued]);

    const previous = useCallback(() => {
        const audio = audioRef.current;
        if (!audio || !collectionQueue) return;
        const { order, index } = collectionQueue;
        if (audio.currentTime <= RESTART_AFTER_SECONDS) {
            // The song before a queued one is where the collection left off.
            if (queuedTrack) return start(collectionQueue);
            if (index > 0 || wraps)
                return start({
                    ...collectionQueue,
                    index: (index - 1 + order.length) % order.length,
                });
        }
        audio.currentTime = 0;
        if (audio.paused) toggle();
    }, [collectionQueue, queuedTrack, wraps, start, toggle]);

    useEffect(() => {
        function onKeyDown(event: KeyboardEvent) {
            if (event.metaKey || event.ctrlKey || event.altKey) return;
            if (!audioRef.current?.src || isTyping(event.target)) return;
            if (inMenu(event.target)) return;
            if (event.key === " ") toggle();
            else if (ownsArrowKeys(event.target)) return;
            else if (event.key === "ArrowLeft") seekBy(-SEEK_STEP_SECONDS);
            else if (event.key === "ArrowRight") seekBy(SEEK_STEP_SECONDS);
            else return;
            event.preventDefault();
        }
        // A focused button would otherwise also "click" on the space key's keyup,
        // toggling twice (or starting whichever song's button has focus).
        function onKeyUp(event: KeyboardEvent) {
            if (event.key !== " " || !audioRef.current?.src) return;
            if (isTyping(event.target) || inMenu(event.target)) return;
            event.preventDefault();
        }
        window.addEventListener("keydown", onKeyDown);
        window.addEventListener("keyup", onKeyUp);
        return () => {
            window.removeEventListener("keydown", onKeyDown);
            window.removeEventListener("keyup", onKeyUp);
        };
    }, [toggle, seekBy]);

    // Lock screen, headphone buttons and media keys.
    useEffect(() => {
        if (!track || !("mediaSession" in navigator)) return;
        const session = navigator.mediaSession;
        session.metadata = new MediaMetadata({
            title: track.title,
            artist: track.artistLine,
            album: track.era.name,
            artwork: IMAGE_SIZES.map((size) => ({
                src: sized(track.cover, size),
                sizes: `${size}x${size}`,
                type: "image/webp",
            })),
        });
        const audio = audioRef.current;
        const handlers: [
            MediaSessionAction,
            MediaSessionActionHandler | null,
        ][] = [
            ["play", () => audio?.play().catch(() => {})],
            ["pause", () => audio?.pause()],
            [
                "seekto",
                (d) => {
                    if (audio && d.seekTime != null)
                        audio.currentTime = d.seekTime;
                },
            ],
            ["previoustrack", previous],
            ["nexttrack", hasNext ? next : null],
        ];
        for (const [action, handler] of handlers) {
            try {
                session.setActionHandler(action, handler);
            } catch {
                // Browsers throw for actions they don't support.
            }
        }
    }, [track, hasNext, next, previous]);

    return (
        <PlayerContext
            value={{
                track,
                collection,
                updateTracks,
                queued,
                setQueued,
                remaining,
                reorderRemaining,
                playing,
                audioRef,
                play,
                playAll,
                addToQueue,
                toggle,
                shuffled,
                toggleShuffle,
                repeat,
                cycleRepeat,
                isLast,
                hasNext,
                next,
                previous,
                seekBy,
            }}
        >
            {children}
            <audio
                ref={audioRef}
                preload="auto"
                loop={repeat === "one"}
                onPlay={() => setPlaying(true)}
                onPause={(event) => {
                    setPlaying(false);
                    // A song that plays to its end pauses just before "ended" fires. By the
                    // spec, "ended" also fires when a paused song is dragged to its end,
                    // which shouldn't start the next one.
                    if (event.currentTarget.ended) next();
                }}
                onEnded={() => setPlaying(false)}
            />
        </PlayerContext>
    );
}
