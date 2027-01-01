"use client";

import { useId, useRef } from "react";
import { ListMusicIcon, XIcon } from "lucide-react";
import { usePlayer } from "@/components/player-provider";
import { ReorderableList } from "@/components/reorderable-list";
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
    const closeRef = useRef<HTMLButtonElement>(null);
    const playingId = useId();
    if (!track || !collection) return null;

    return (
        <>
            <div className="flex items-center justify-between pt-2 pr-3.5 pl-6">
                <DrawerTitle className="text-xl">Up next</DrawerTitle>
                <DrawerClose
                    ref={closeRef}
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
                <section>
                    <Heading id={playingId}>
                        {repeat === "one"
                            ? "Repeating until you skip"
                            : "Now playing"}
                    </Heading>
                    <ol aria-labelledby={playingId}>
                        <li>
                            <Song track={track} eager />
                        </li>
                    </ol>
                </section>
                <Queue onEmpty={() => closeRef.current?.focus()} />
                <Remaining />
                {queued.length + remaining.length === 0 && (
                    <p className="text-muted-foreground">
                        Nothing plays after this song.
                    </p>
                )}
            </div>
        </>
    );
}

// Focus is moved off a button before the button goes away, so it isn't lost.
function Queue({ onEmpty }: { onEmpty: () => void }) {
    const { queued, setQueued } = usePlayer();
    const titleId = useId();
    if (queued.length === 0) return null;

    function remove(id: string, row: Element | null) {
        const neighbor = row?.nextElementSibling ?? row?.previousElementSibling;
        const button = neighbor?.querySelector<HTMLElement>("[data-remove]");
        if (button) button.focus();
        else onEmpty();
        setQueued((queued) => queued.filter((song) => song.id !== id));
    }

    return (
        <section>
            <div className="flex items-start justify-between">
                <Heading id={titleId}>Queue</Heading>
                <Button
                    variant="ghost"
                    size="sm"
                    className="relative -my-1 text-muted-foreground after:absolute after:-inset-2"
                    aria-label="Clear queue"
                    onClick={() => {
                        onEmpty();
                        setQueued([]);
                    }}
                >
                    Clear
                </Button>
            </div>
            <ReorderableList
                items={queued}
                nameOf={({ track }) => track.title}
                onReorder={setQueued}
                aria-labelledby={titleId}
            >
                {({ id, track }, i) => (
                    <Song track={track} eager={i < EAGER_COVERS}>
                        <Button
                            variant="ghost"
                            className="size-10 rounded-full text-muted-foreground"
                            aria-label={`Remove ${track.title} from queue`}
                            data-remove=""
                            onClick={(event) =>
                                remove(id, event.currentTarget.closest("li"))
                            }
                        >
                            <XIcon />
                        </Button>
                    </Song>
                )}
            </ReorderableList>
        </section>
    );
}

function Remaining() {
    const { collection, remaining, reorderRemaining, repeat } = usePlayer();
    const titleId = useId();
    if (!collection || remaining.length === 0) return null;

    // The current song is always a full round away, so its next turn can't be moved.
    const again = repeat === "off" ? undefined : remaining.at(-1);
    const songs = again ? remaining.slice(0, -1) : remaining;

    return (
        <section>
            <Heading id={titleId}>Next from {collection.name}</Heading>
            <ReorderableList
                items={songs}
                nameOf={(track) => track.title}
                onReorder={reorderRemaining}
                pinned={
                    again && (
                        <Song
                            track={again}
                            eager={songs.length < EAGER_COVERS}
                        />
                    )
                }
                aria-labelledby={titleId}
            >
                {(track, i) => <Song track={track} eager={i < EAGER_COVERS} />}
            </ReorderableList>
        </section>
    );
}

function Heading({ id, children }: { id: string; children: React.ReactNode }) {
    return (
        <h3 id={id} className="mb-2 text-sm text-muted-foreground">
            {children}
        </h3>
    );
}

function Song({
    track,
    eager,
    children,
}: {
    track: Track;
    eager: boolean;
    children?: React.ReactNode;
}) {
    return (
        <div className="group/track flex min-w-0 flex-1 items-center gap-3">
            <Cover
                src={track.cover}
                sizes="40px"
                eager={eager}
                className="size-10 shrink-0 rounded-sm"
            />
            <SongText track={track} current={false} />
            {children}
        </div>
    );
}
