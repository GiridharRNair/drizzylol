"use client";

import { useId, useRef } from "react";
import { ListMusicIcon } from "lucide-react";
import { usePlayer } from "@/components/player-provider";
import {
    EAGER_COVERS,
    RemovableSongs,
    SmallSong,
} from "@/components/removable-songs";
import { ReorderableList } from "@/components/reorderable-list";
import {
    PanelHeading,
    SidePanel,
    SidePanelContent,
} from "@/components/side-panel";
import { Button } from "@/components/ui/button";
import { DrawerTrigger } from "@/components/ui/drawer";
import { cn } from "@/lib/utils";

export function QueueButton({
    className,
    iconClassName = "size-4",
}: {
    className?: string;
    iconClassName?: string;
}) {
    const closeRef = useRef<HTMLButtonElement>(null);

    return (
        <SidePanel>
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
            <SidePanelContent
                title="Up next"
                closeLabel="Close queue"
                closeRef={closeRef}
            >
                <UpNext onQueueEmpty={() => closeRef.current?.focus()} />
            </SidePanelContent>
        </SidePanel>
    );
}

function UpNext({ onQueueEmpty }: { onQueueEmpty: () => void }) {
    const { track, hasNext, repeat } = usePlayer();
    const playingId = useId();
    if (!track) return null;

    return (
        <>
            <section>
                <PanelHeading id={playingId}>
                    {repeat === "one"
                        ? "Repeating until you skip"
                        : "Now playing"}
                </PanelHeading>
                <ol aria-labelledby={playingId}>
                    <li>
                        <SmallSong track={track} eager />
                    </li>
                </ol>
            </section>
            <Queue onEmpty={onQueueEmpty} />
            <Remaining />
            {!hasNext && (
                <p className="text-muted-foreground">
                    Nothing plays after this song.
                </p>
            )}
        </>
    );
}

function Queue({ onEmpty }: { onEmpty: () => void }) {
    const { queued, setQueued } = usePlayer();
    const titleId = useId();
    if (queued.length === 0) return null;

    return (
        <section>
            <div className="flex items-start justify-between">
                <PanelHeading id={titleId}>Queue</PanelHeading>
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
            <RemovableSongs
                items={queued}
                trackOf={({ track }) => track}
                from="queue"
                onReorder={setQueued}
                onRemove={({ id }) =>
                    setQueued((queued) =>
                        queued.filter((song) => song.id !== id),
                    )
                }
                onEmpty={onEmpty}
                aria-labelledby={titleId}
            />
        </section>
    );
}

function Remaining() {
    const { collection, remaining, again, reorderRemaining } = usePlayer();
    const titleId = useId();
    if (!collection || (remaining.length === 0 && !again)) return null;

    return (
        <section>
            <PanelHeading id={titleId}>
                Next from {collection.name}
            </PanelHeading>
            <ReorderableList
                items={remaining}
                nameOf={(track) => track.title}
                onReorder={reorderRemaining}
                pinned={
                    again && (
                        <SmallSong
                            track={again}
                            eager={remaining.length < EAGER_COVERS}
                        />
                    )
                }
                aria-labelledby={titleId}
            >
                {(track, i) => (
                    <SmallSong track={track} eager={i < EAGER_COVERS} />
                )}
            </ReorderableList>
        </section>
    );
}
