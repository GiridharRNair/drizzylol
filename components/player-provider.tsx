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
const VOLUME_KEY = "volume";

type Player = {
    track: Track | null;
    playing: boolean;
    audioRef: RefObject<HTMLAudioElement | null>;
    // One song at a time, no queue: playing another song replaces this one, and the
    // player stops when a song ends. Playing the current song again toggles it.
    play: (track: Track) => void;
    toggle: () => void;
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
            target.closest("input, textarea, select") !== null)
    );
}

// Arrow keys still move a focused slider (seek or volume) instead of seeking twice.
function ownsArrowKeys(target: EventTarget | null): boolean {
    return (
        target instanceof HTMLElement &&
        target.closest('[role="slider"]') !== null
    );
}

// Lives in the root layout, which doesn't re-render on navigation, so the song keeps
// playing while moving between the home page and any era.
export function PlayerProvider({ children }: { children: React.ReactNode }) {
    const audioRef = useRef<HTMLAudioElement>(null);
    const [track, setTrack] = useState<Track | null>(null);
    const [playing, setPlaying] = useState(false);

    const toggle = useCallback(() => {
        const audio = audioRef.current;
        if (!audio?.src) return;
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

    const play = useCallback(
        (song: Track) => {
            const audio = audioRef.current;
            if (!audio) return;
            if (track?.id === song.id) return toggle();
            // Started inside the click handler so mobile browsers count it as user-initiated.
            audio.src = song.stream;
            audio.play().catch(() => {});
            setTrack(song);
        },
        [track, toggle],
    );

    useEffect(() => {
        try {
            const saved = Number(localStorage.getItem(VOLUME_KEY));
            if (audioRef.current && saved > 0 && saved <= 1) {
                audioRef.current.volume = saved;
            }
        } catch {}
    }, []);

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
            // Every size, so the system picks what fits its lock screen or notification.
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
                "seekbackward",
                (d) => seekBy(-(d.seekOffset ?? SEEK_STEP_SECONDS)),
            ],
            ["seekforward", (d) => seekBy(d.seekOffset ?? SEEK_STEP_SECONDS)],
            [
                "seekto",
                (d) => {
                    if (audio && d.seekTime != null)
                        audio.currentTime = d.seekTime;
                },
            ],
            // No queue, so there's nothing to skip to.
            ["previoustrack", null],
            ["nexttrack", null],
        ];
        for (const [action, handler] of handlers) {
            try {
                session.setActionHandler(action, handler);
            } catch {
                // Browsers throw for actions they don't support.
            }
        }
    }, [track, seekBy]);

    return (
        <PlayerContext
            value={{ track, playing, audioRef, play, toggle, seekBy }}
        >
            {children}
            <audio
                ref={audioRef}
                preload="auto"
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onEnded={() => setPlaying(false)}
                onVolumeChange={(event) => {
                    try {
                        localStorage.setItem(
                            VOLUME_KEY,
                            String(event.currentTarget.volume),
                        );
                    } catch {}
                }}
            />
        </PlayerContext>
    );
}
