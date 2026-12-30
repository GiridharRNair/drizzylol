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
import type { Track } from "@/models/track";

const SEEK_STEP_SECONDS = 5;
const RESTART_AFTER_SECONDS = 3;

type Player = {
    track: Track | null;
    playing: boolean;
    audioRef: RefObject<HTMLAudioElement | null>;
    // The list decides what plays next, and stays the same while browsing other pages.
    play: (track: Track, list: Track[]) => void;
    toggle: () => void;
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

// Base UI's sliders focus a hidden range input, which isn't something you type in.
const SLIDER = 'input[type="range"]';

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
    const [current, setCurrent] = useState<{
        list: Track[];
        index: number;
    } | null>(null);
    const [playing, setPlaying] = useState(false);

    const track = current && current.list[current.index];
    const hasNext = current !== null && current.index < current.list.length - 1;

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

    const start = useCallback((list: Track[], index: number) => {
        const audio = audioRef.current;
        if (!audio) return;
        // Started inside the click handler so mobile browsers count it as user-initiated.
        audio.src = list[index].stream;
        audio.play().catch(() => {});
        setCurrent({ list, index });
    }, []);

    const play = useCallback(
        (song: Track, list: Track[]) => {
            if (track?.id === song.id) toggle();
            else start(list, list.indexOf(song));
        },
        [track, toggle, start],
    );

    const next = useCallback(() => {
        if (current && hasNext) start(current.list, current.index + 1);
    }, [current, hasNext, start]);

    const previous = useCallback(() => {
        const audio = audioRef.current;
        if (!audio || !current) return;
        if (current.index > 0 && audio.currentTime <= RESTART_AFTER_SECONDS)
            return start(current.list, current.index - 1);
        audio.currentTime = 0;
        if (audio.paused) toggle();
    }, [current, start, toggle]);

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
                playing,
                audioRef,
                play,
                toggle,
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
