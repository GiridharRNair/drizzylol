"use client";

import type { CSSProperties } from "react";
import { ChevronDownIcon, CirclePlusIcon } from "lucide-react";
import { AddToPlaylistDrawer } from "@/components/add-to-playlist";
import { Marquee } from "@/components/marquee";
import {
    LOAD_ERROR,
    NextButton,
    PlayButton,
    PreviousButton,
    RepeatButton,
    SeekSlider,
    ShuffleButton,
} from "@/components/player-controls";
import { Cover, SongName } from "@/components/song-details";
import { Button } from "@/components/ui/button";
import {
    Drawer,
    DrawerClose,
    DrawerContent,
    DrawerDescription,
    DrawerTitle,
    DrawerTrigger,
} from "@/components/ui/drawer";
import { QueueButton } from "@/components/up-next";
import { usePlayback, type Playback } from "@/hooks/use-playback";
import { formatTime } from "@/lib/time";
import type { Track } from "@/models/track";

export function MobilePlayer({ track }: { track: Track }) {
    const playback = usePlayback();
    const { position, length } = playback;
    const played = length ? (position / length) * 100 : 0;

    return (
        <footer className="px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <div className="pointer-events-auto relative flex items-center gap-2 rounded-2xl border bg-background/90 p-2 shadow-lg backdrop-blur-md">
                <Drawer>
                    <DrawerTrigger className="flex min-w-0 flex-1 items-center gap-3 text-left outline-none after:absolute after:inset-0 after:rounded-[inherit] focus-visible:after:ring-3 focus-visible:after:ring-ring/50">
                        <Cover
                            src={track.cover}
                            sizes="40px"
                            eager
                            className="size-10 shrink-0 rounded-lg"
                        />
                        <span className="sr-only">Open player: </span>
                        <span key={track.id} className="min-w-0 flex-1">
                            <span className="block text-sm">
                                <Marquee always>
                                    <SongName track={track} />
                                </Marquee>
                            </span>{" "}
                            <span className="block text-xs text-muted-foreground">
                                <Marquee key={String(playback.failed)} always>
                                    {playback.failed
                                        ? LOAD_ERROR
                                        : track.subtitle}
                                </Marquee>
                            </span>
                        </span>
                    </DrawerTrigger>
                    <DrawerContent className="data-[swipe-axis=y]:[--drawer-content-height:100dvh] data-[swipe-axis=y]:[--drawer-content-max-height:none] data-[swipe-direction=down]:rounded-none data-[swipe-direction=down]:border-t-0">
                        <FullScreenPlayer track={track} playback={playback} />
                    </DrawerContent>
                </Drawer>
                <AddToPlaylistDrawer
                    track={track}
                    render={
                        <Button
                            variant="ghost"
                            className="z-10 size-10 rounded-full"
                        />
                    }
                    aria-label="Add to playlist"
                >
                    <CirclePlusIcon className="size-5" />
                </AddToPlaylistDrawer>
                <PlayButton className="z-10 size-10" />
                <span
                    data-slot="player-progress"
                    aria-hidden
                    className="pointer-events-none absolute -inset-px rounded-[inherit] border-b-2 border-primary mask-[linear-gradient(to_right,black_var(--played),transparent_var(--played))]"
                    style={{ "--played": `${played}%` } as CSSProperties}
                />
            </div>
        </footer>
    );
}

function FullScreenPlayer({
    track,
    playback,
}: {
    track: Track;
    playback: Playback;
}) {
    const { position, length, failed } = playback;
    const detail = failed
        ? LOAD_ERROR
        : [...track.mainArtists, ...track.featuredArtists].join(", ");

    return (
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-6 pt-2 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
            <div className="-mx-2.5 flex justify-between">
                <DrawerClose
                    render={
                        <Button
                            variant="ghost"
                            className="size-11 rounded-full"
                        />
                    }
                    aria-label="Close player"
                >
                    <ChevronDownIcon className="size-6" />
                </DrawerClose>
                <QueueButton className="size-11" iconClassName="size-5" />
            </div>

            <div className="flex flex-1 flex-col gap-6 landscape:flex-row landscape:items-center">
                <div className="flex min-h-40 flex-1 items-center justify-center self-stretch @container-size">
                    <Cover
                        src={track.cover}
                        sizes="512px"
                        eager
                        className="size-[min(100cqw,100cqh,512px)] rounded-xl"
                    />
                </div>

                <div className="mx-auto w-full max-w-lg min-w-0 landscape:flex-1">
                    <DrawerTitle className="text-xl">
                        <Marquee key={track.id} always>
                            <SongName track={track} />
                        </Marquee>
                    </DrawerTitle>
                    <DrawerDescription aria-live="polite" className="text-base">
                        <Marquee key={detail} always>
                            {detail}
                        </Marquee>
                    </DrawerDescription>

                    <SeekSlider
                        playback={playback}
                        className="mt-3 *:data-horizontal:py-4.75 **:data-[slot=slider-thumb]:size-4 **:data-[slot=slider-track]:data-horizontal:h-1.5"
                    />
                    <div className="flex justify-between text-xs text-muted-foreground tabular-nums">
                        <span>{formatTime(position)}</span>
                        <span>{formatTime(length)}</span>
                    </div>

                    <div className="mx-auto mt-4 flex max-w-sm items-center justify-between">
                        <ShuffleButton
                            className="size-12"
                            iconClassName="size-6"
                        />
                        <PreviousButton
                            className="size-14"
                            iconClassName="size-6"
                        />
                        <PlayButton
                            variant="default"
                            className="size-16"
                            iconClassName="size-7"
                        />
                        <NextButton
                            className="size-14"
                            iconClassName="size-6"
                        />
                        <RepeatButton
                            className="size-12"
                            iconClassName="size-6"
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}
