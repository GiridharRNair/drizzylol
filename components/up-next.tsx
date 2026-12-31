"use client";

import { useId } from "react";
import { ListMusicIcon, XIcon } from "lucide-react";
import { usePlayer } from "@/components/player-provider";
import { Cover, SongText } from "@/components/song-details";
import { Button } from "@/components/ui/button";
import {
    Drawer,
    DrawerClose,
    DrawerContent,
    DrawerTitle,
    DrawerTrigger,
} from "@/components/ui/drawer";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import type { Track } from "@/models/track";

const EAGER_COVERS = 12;

export function QueueButton({
    className,
    iconClassName = "size-4",
}: {
    className?: string;
    iconClassName?: string;
}) {
    const isMobile = useIsMobile();

    return (
        <Drawer swipeDirection={isMobile ? "down" : "right"}>
            <DrawerTrigger
                render={
                    <Button
                        variant="ghost"
                        size="icon-lg"
                        className={cn("rounded-full", className)}
                    />
                }
                aria-label="Queue"
            >
                <ListMusicIcon className={iconClassName} />
            </DrawerTrigger>
            <DrawerContent className="data-[swipe-axis=y]:[--drawer-content-height:100dvh] data-[swipe-axis=y]:[--drawer-content-max-height:none] data-[swipe-direction=down]:rounded-none data-[swipe-direction=down]:border-t-0">
                <UpNext />
            </DrawerContent>
        </Drawer>
    );
}

function UpNext() {
    const { track, collection, queued, remaining, repeat } = usePlayer();
    if (!track || !collection) return null;

    return (
        <>
            <div className="flex items-center justify-between pt-2 pr-3.5 pl-6">
                <DrawerTitle className="text-xl">Up next</DrawerTitle>
                <DrawerClose
                    render={
                        <Button
                            variant="ghost"
                            className="size-11 rounded-full"
                        />
                    }
                    aria-label="Close queue"
                >
                    <XIcon className="size-5" />
                </DrawerClose>
            </div>
            <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-6 pt-2 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
                <Songs
                    title={
                        repeat === "one"
                            ? "Repeating until you skip"
                            : "Now playing"
                    }
                    songs={[track]}
                />
                <Songs title="Queue" songs={queued} />
                <Songs
                    title={`Next from ${collection.name}`}
                    songs={remaining}
                />
                {queued.length + remaining.length === 0 && (
                    <p className="text-muted-foreground">
                        Nothing plays after this song.
                    </p>
                )}
            </div>
        </>
    );
}

function Songs({ title, songs }: { title: string; songs: Track[] }) {
    const titleId = useId();
    if (songs.length === 0) return null;

    return (
        <section>
            <h3 id={titleId} className="mb-2 text-sm text-muted-foreground">
                {title}
            </h3>
            <ol aria-labelledby={titleId} className="space-y-3">
                {songs.map((track, i) => (
                    <li
                        // The same song can be queued more than once.
                        key={`${i}-${track.id}`}
                        className="group/track flex items-center gap-3"
                    >
                        <Cover
                            src={track.cover}
                            sizes="40px"
                            eager={i < EAGER_COVERS}
                            className="size-10 shrink-0 rounded-sm"
                        />
                        <SongText track={track} current={false} />
                    </li>
                ))}
            </ol>
        </section>
    );
}
