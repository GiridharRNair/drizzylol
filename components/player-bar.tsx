"use client";

import { Volume2Icon, VolumeXIcon } from "lucide-react";
import { AddToPlaylistMenu } from "@/components/add-to-playlist";
import { Marquee } from "@/components/marquee";
import { MobilePlayer } from "@/components/mobile-player";
import {
    first,
    LOAD_ERROR,
    NextButton,
    PlayButton,
    PreviousButton,
    RepeatButton,
    SeekSlider,
    ShuffleButton,
} from "@/components/player-controls";
import { usePlayer } from "@/components/player-provider";
import { Cover, SongName } from "@/components/song-details";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { QueueButton } from "@/components/up-next";
import { usePlayback } from "@/hooks/use-playback";
import { useIsMobile } from "@/hooks/use-mobile";
import { formatTime } from "@/lib/time";
import type { Track } from "@/models/track";

export function PlayerDock() {
    const { track } = usePlayer();
    const isMobile = useIsMobile();
    if (!track) return null;

    return isMobile ? (
        <MobilePlayer track={track} />
    ) : (
        <footer className="pointer-events-auto border-t bg-background/90 backdrop-blur-md">
            <PlayerBar track={track} />
        </footer>
    );
}

function PlayerBar({ track }: { track: Track }) {
    const { audioRef } = usePlayer();
    const playback = usePlayback();
    const { position, length, volume, muted, failed } = playback;

    return (
        <div className="mx-auto grid w-full max-w-screen-2xl grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)] items-center gap-6 px-6 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <div className="flex min-w-0 items-center gap-3">
                <Cover
                    src={track.cover}
                    sizes="48px"
                    eager
                    className="size-12 shrink-0 rounded-sm"
                />
                <div key={track.id} className="min-w-0">
                    <p className="text-sm">
                        <Marquee always>
                            <SongName track={track} />
                        </Marquee>
                    </p>
                    <p className="text-xs text-muted-foreground">
                        <Marquee key={String(failed)} always>
                            {failed ? LOAD_ERROR : track.subtitle}
                        </Marquee>
                    </p>
                </div>
                <AddToPlaylistMenu track={track} />
            </div>
            <div className="flex w-full max-w-2xl flex-col items-center justify-self-center">
                <div className="z-10 -mb-1.5 flex items-center gap-1">
                    <ShuffleButton />
                    <PreviousButton />
                    <PlayButton />
                    <NextButton />
                    <RepeatButton />
                </div>
                <div className="flex w-full items-center gap-3">
                    <span className="w-10 text-right text-xs text-muted-foreground tabular-nums">
                        {formatTime(position)}
                    </span>
                    <SeekSlider playback={playback} />
                    <span className="w-10 text-xs text-muted-foreground tabular-nums">
                        {formatTime(length)}
                    </span>
                </div>
            </div>
            <div className="-ml-6 flex min-w-0 items-center justify-end gap-1">
                <QueueButton className="size-7 text-muted-foreground" />
                <div className="hidden w-36 min-w-0 items-center gap-2 pointer-fine:flex">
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
                        {muted || volume === 0 ? (
                            <VolumeXIcon />
                        ) : (
                            <Volume2Icon />
                        )}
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
        </div>
    );
}
