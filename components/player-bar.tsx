"use client";

import { useEffect, useState } from "react";
import { PauseIcon, PlayIcon, Volume2Icon, VolumeXIcon } from "lucide-react";
import { Marquee } from "@/components/marquee";
import { usePlayer } from "@/components/player-provider";
import { Cover } from "@/components/song-list";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { formatTime } from "@/lib/time";

// Base UI hands back a number or an array depending on how `value` was passed.
function first(value: number | readonly number[]): number {
    return typeof value === "number" ? value : value[0];
}

export function PlayerDock() {
    const { track } = usePlayer();
    if (!track) return null;
    return (
        <footer className="sticky bottom-0 z-20 border-t bg-background/90 backdrop-blur-md">
            <PlayerBar />
        </footer>
    );
}

function PlayerBar() {
    const { track, playing, audioRef, toggle } = usePlayer();
    const [time, setTime] = useState(0);
    const [duration, setDuration] = useState(0);
    // While dragging the seek bar, show where it will land instead of the playhead.
    const [scrub, setScrub] = useState<number | null>(null);
    const [volume, setVolume] = useState(1);
    const [muted, setMuted] = useState(false);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        const audio = audioRef.current;
        if (!audio) return;
        const sync = () => {
            setTime(audio.currentTime);
            setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
            setVolume(audio.volume);
            setMuted(audio.muted);
        };
        const onLoad = () => {
            setFailed(false);
            sync();
        };
        const onError = () => setFailed(true);
        const events: [string, () => void][] = [
            ["timeupdate", sync],
            ["durationchange", sync],
            ["seeked", sync],
            ["volumechange", sync],
            ["loadstart", onLoad],
            ["error", onError],
        ];
        sync();
        for (const [name, handler] of events)
            audio.addEventListener(name, handler);
        return () => {
            for (const [name, handler] of events)
                audio.removeEventListener(name, handler);
        };
    }, [audioRef]);

    if (!track) return null;

    // The API's duration fills in until the file's own metadata has loaded.
    const length = duration || track.durationSeconds;
    const position = scrub ?? Math.min(time, length);
    const PlayPauseIcon = playing ? PauseIcon : PlayIcon;

    return (
        // Desktop: equal side columns, so the play button and seek bar sit in the middle.
        <div className="mx-auto flex w-full max-w-screen-2xl flex-wrap items-center gap-x-3 gap-y-1 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)] md:gap-6 md:px-6">
            <div className="flex min-w-0 flex-1 items-center gap-3">
                <Cover
                    src={track.cover}
                    sizes="40px"
                    eager
                    className="size-10 shrink-0 rounded-sm"
                />
                {/* Keyed so the marquees re-measure for each song. */}
                <div key={track.id} className="min-w-0">
                    <p className="text-sm">
                        <Marquee always>
                            {track.name}
                            {track.version && (
                                <span className="text-muted-foreground">
                                    {" "}
                                    [{track.version}]
                                </span>
                            )}
                        </Marquee>
                    </p>
                    <p className="text-xs text-muted-foreground">
                        <Marquee key={String(failed)} always>
                            {failed
                                ? "Couldn't play this song"
                                : track.subtitle}
                        </Marquee>
                    </p>
                </div>
            </div>

            {/* On phones `contents`: the button stays beside the song and the seek bar wraps below. */}
            <div className="contents md:flex md:w-full md:max-w-2xl md:items-center md:gap-3 md:justify-self-center">
                <Button
                    variant="ghost"
                    size="icon-lg"
                    className="rounded-full"
                    onClick={toggle}
                    aria-label={playing ? "Pause" : "Play"}
                >
                    <PlayPauseIcon
                        className="size-5"
                        fill="currentColor"
                        strokeWidth={0}
                    />
                </Button>

                <div className="flex basis-full items-center gap-3 md:flex-1 md:basis-auto">
                    <span className="w-10 text-right text-xs text-muted-foreground tabular-nums">
                        {formatTime(position)}
                    </span>
                    <Slider
                        aria-label="Seek"
                        className="py-2"
                        min={0}
                        max={length || 1}
                        step={0.1}
                        value={[position]}
                        getAriaValueText={(_, value) =>
                            `${formatTime(value)} of ${formatTime(length)}`
                        }
                        disabled={!length}
                        onValueChange={(value) => setScrub(first(value))}
                        onValueCommitted={(value) => {
                            if (audioRef.current)
                                audioRef.current.currentTime = first(value);
                            setScrub(null);
                        }}
                    />
                    <span className="w-10 text-xs text-muted-foreground tabular-nums">
                        {formatTime(length)}
                    </span>
                </div>
            </div>

            {/* Phones set volume with their hardware buttons, and iOS ignores it anyway. */}
            <div className="hidden w-36 items-center gap-2 pointer-fine:md:flex md:justify-self-end">
                <Button
                    variant="ghost"
                    size="icon-sm"
                    className="text-muted-foreground"
                    onClick={() => {
                        const audio = audioRef.current;
                        if (!audio) return;
                        audio.muted = !audio.muted;
                        if (!audio.muted && audio.volume === 0)
                            audio.volume = 1;
                    }}
                    aria-label={muted ? "Unmute" : "Mute"}
                >
                    {muted || volume === 0 ? <VolumeXIcon /> : <Volume2Icon />}
                </Button>
                <Slider
                    aria-label="Volume"
                    min={0}
                    max={1}
                    step={0.01}
                    value={[muted ? 0 : volume]}
                    getAriaValueText={(_, value) =>
                        `${Math.round(value * 100)}%`
                    }
                    onValueChange={(value) => {
                        const audio = audioRef.current;
                        if (!audio) return;
                        audio.volume = first(value);
                        audio.muted = first(value) === 0;
                    }}
                />
            </div>
        </div>
    );
}
