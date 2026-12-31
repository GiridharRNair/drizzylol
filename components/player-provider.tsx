"use client";

import {
    createContext,
    use,
    useCallback,
    useEffect,
    useRef,
    useState,
    type RefObject,
} from "react";
import { IMAGE_SIZES, sized } from "@/lib/image";
import { shuffle } from "@/lib/shuffle";
import type { Collection } from "@/models/collection";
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

type Player = {
    track: Track | null;
    collectionId: string | null;
    playing: boolean;
    audioRef: RefObject<HTMLAudioElement | null>;
    play: (track: Track, collection: Collection) => void;
    playAll: (collection: Collection) => void;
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

// Arrow keys still move a focused slider (seek or volume) instead of seeking twice.
function ownsArrowKeys(target: EventTarget | null): boolean {
    return target instanceof HTMLElement && target.closest(SLIDER) !== null;
}

export function PlayerProvider({ children }: { children: React.ReactNode }) {
    const audioRef = useRef<HTMLAudioElement>(null);
    const [collectionQueue, setCollectionQueue] =
        useState<CollectionQueue | null>(null);
    const [shuffled, setShuffled] = useState(false);
    const [repeat, setRepeat] = useState<RepeatMode>("off");
    const [playing, setPlaying] = useState(false);

    const track =
        collectionQueue && collectionQueue.order[collectionQueue.index];
    const collectionId = collectionQueue && collectionQueue.collection.id;
    const isLast =
        collectionQueue !== null &&
        collectionQueue.index === collectionQueue.order.length - 1;
    // Repeat one wraps around too, so skipping always leads to another song.
    const wraps = repeat !== "off";
    const hasNext = collectionQueue !== null && (!isLast || wraps);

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

    const start = useCallback((queue: CollectionQueue) => {
        const audio = audioRef.current;
        if (!audio) return;
        // Started inside the click handler so mobile browsers count it as user-initiated.
        audio.src = queue.order[queue.index].stream;
        audio.play().catch(() => {});
        setCollectionQueue(queue);
    }, []);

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

    const toggleShuffle = useCallback(() => {
        setShuffled(!shuffled);
        if (collectionQueue && track)
            setCollectionQueue(
                queueFrom(collectionQueue.collection, track, !shuffled),
            );
    }, [shuffled, collectionQueue, track]);

    const cycleRepeat = useCallback(
        () => setRepeat((mode) => NEXT_REPEAT_MODE[mode]),
        [],
    );

    const next = useCallback(() => {
        if (!collectionQueue || !hasNext) return;
        const { order, index } = collectionQueue;
        start({ ...collectionQueue, index: (index + 1) % order.length });
    }, [collectionQueue, hasNext, start]);

    const previous = useCallback(() => {
        const audio = audioRef.current;
        if (!audio || !collectionQueue) return;
        const { order, index } = collectionQueue;
        if ((index > 0 || wraps) && audio.currentTime <= RESTART_AFTER_SECONDS)
            return start({
                ...collectionQueue,
                index: (index - 1 + order.length) % order.length,
            });
        audio.currentTime = 0;
        if (audio.paused) toggle();
    }, [collectionQueue, wraps, start, toggle]);

    useEffect(() => {
        function onKeyDown(event: KeyboardEvent) {
            if (event.metaKey || event.ctrlKey || event.altKey) return;
            if (!audioRef.current?.src || isTyping(event.target)) return;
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
            if (isTyping(event.target)) return;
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
                collectionId,
                playing,
                audioRef,
                play,
                playAll,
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
