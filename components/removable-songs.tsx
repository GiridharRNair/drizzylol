"use client";

import { XIcon } from "lucide-react";
import { ReorderableList } from "@/components/reorderable-list";
import { Cover, SongText } from "@/components/song-details";
import { Button } from "@/components/ui/button";
import type { Track } from "@/models/track";

export const EAGER_COVERS = 12;

export function SmallSong({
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

// Songs that can be moved and removed.
export function RemovableSongs<T extends { id: string }>({
    items,
    trackOf,
    from,
    onReorder,
    onRemove,
    onEmpty,
    "aria-labelledby": labelledBy,
}: {
    items: T[];
    trackOf: (item: T) => Track;
    // What they are removed from, for screen readers.
    from: string;
    onReorder: (items: T[]) => void;
    onRemove: (item: T) => void;
    // Called before the last song goes away, to move focus somewhere else.
    onEmpty: () => void;
    "aria-labelledby": string;
}) {
    // Focus is moved off a button before the button goes away, so it isn't lost.
    function remove(item: T, row: Element | null) {
        const neighbor = row?.nextElementSibling ?? row?.previousElementSibling;
        const button = neighbor?.querySelector<HTMLElement>("[data-remove]");
        if (button) button.focus();
        else onEmpty();
        onRemove(item);
    }

    return (
        <ReorderableList
            items={items}
            nameOf={(item) => trackOf(item).title}
            onReorder={onReorder}
            aria-labelledby={labelledBy}
        >
            {(item, i) => (
                <SmallSong track={trackOf(item)} eager={i < EAGER_COVERS}>
                    <Button
                        variant="ghost"
                        className="size-10 rounded-full text-muted-foreground"
                        aria-label={`Remove ${trackOf(item).title} from ${from}`}
                        data-remove=""
                        onClick={(event) =>
                            remove(item, event.currentTarget.closest("li"))
                        }
                    >
                        <XIcon />
                    </Button>
                </SmallSong>
            )}
        </ReorderableList>
    );
}
