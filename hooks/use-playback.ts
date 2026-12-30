"use client";

import { useEffect, useState } from "react";
import { usePlayer } from "@/components/player-provider";

const EVENTS = [
    "timeupdate",
    "durationchange",
    "seeked",
    "volumechange",
    "loadstart",
    "error",
];

export type Playback = {
    position: number;
    length: number;
    volume: number;
    muted: boolean;
    failed: boolean;
    scrub: (seconds: number) => void;
    seek: (seconds: number) => void;
};

export function usePlayback(): Playback {
    const { track, audioRef } = usePlayer();
    const [time, setTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [volume, setVolume] = useState(1);
    const [muted, setMuted] = useState(false);
    const [failed, setFailed] = useState(false);
    const [scrubbed, setScrubbed] = useState<number | null>(null);

    useEffect(() => {
        const audio = audioRef.current;
        if (!audio) return;
        const sync = () => {
            setTime(audio.currentTime);
            setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
            setVolume(audio.volume);
            setMuted(audio.muted);
            setFailed(audio.error !== null);
        };
        sync();
        for (const name of EVENTS) audio.addEventListener(name, sync);
        return () => {
            for (const name of EVENTS) audio.removeEventListener(name, sync);
        };
    }, [audioRef]);

    const length = duration || (track?.durationSeconds ?? 0);

    return {
        position: scrubbed ?? Math.min(time, length),
        length,
        volume,
        muted,
        failed,
        scrub: setScrubbed,
        seek: (seconds) => {
            if (audioRef.current) audioRef.current.currentTime = seconds;
            setScrubbed(null);
        },
    };
}
