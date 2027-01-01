"use client";

import { useRef, useState } from "react";
import {
    CircleMinusIcon,
    CirclePlusIcon,
    EllipsisIcon,
    EllipsisVerticalIcon,
    ListPlusIcon,
} from "lucide-react";
import {
    AddToPlaylistDrawer,
    PlaylistMenuItems,
} from "@/components/add-to-playlist";
import { usePlayer } from "@/components/player-provider";
import { SongName } from "@/components/song-details";
import {
    SongDrawerAction,
    SongDrawerActions,
    SongDrawerHeader,
} from "@/components/song-drawer";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerTrigger } from "@/components/ui/drawer";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSub,
    DropdownMenuSubContent,
    DropdownMenuSubTrigger,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "@/components/ui/toast";
import { useIsMobile } from "@/hooks/use-mobile";
import { usePlaylistEdits } from "@/hooks/use-playlist-edits";
import { announceChange, playlistStore } from "@/hooks/use-playlists";
import { playlistIdOf } from "@/lib/playlists";
import type { Collection } from "@/models/collection";
import type { Track } from "@/models/track";

type MenuProps = {
    track: Track;
    vertical?: boolean;
    onAddToQueue: () => void;
    // Only for songs shown in a playlist.
    onRemove?: () => void;
};

export function SongMenu({
    track,
    collection,
    vertical,
}: {
    track: Track;
    collection: Collection;
    vertical?: boolean;
}) {
    const { addToQueue } = usePlayer();
    const isMobile = useIsMobile();
    const Menu = isMobile ? SongDrawer : SongDropdown;
    const remove = useRemoveFromPlaylist(track, collection);

    return (
        <Menu
            track={track}
            vertical={vertical}
            onAddToQueue={() => {
                addToQueue(track, collection);
                toast.add({
                    title: "Added to queue",
                });
            }}
            onRemove={remove}
        />
    );
}

function useRemoveFromPlaylist(track: Track, collection: Collection) {
    const edits = usePlaylistEdits();
    const id = playlistIdOf(collection);
    if (id === null) return undefined;

    return () => {
        const index = playlistStore
            .get()
            .find((playlist) => playlist.id === id)
            ?.songIds.indexOf(track.id);
        announceChange(
            edits.removeSong(id, track),
            `Removed from ${collection.name}`,
            () => announceChange(edits.addSong(id, track, index)),
        );
    };
}

// The menu goes away with the song it is for, so the song is removed once the menu has
// closed. Focus moves to the next song's menu, so it isn't lost.
function useRemoveOnceClosed(onRemove?: () => void) {
    const buttonRef = useRef<HTMLButtonElement>(null);
    const [removing, setRemoving] = useState(false);

    return {
        buttonRef,
        startRemoving: () => setRemoving(true),
        onOpenChangeComplete(open: boolean) {
            if (open || !removing) return;
            const row = buttonRef.current?.closest("li");
            const neighbor =
                row?.nextElementSibling ?? row?.previousElementSibling;
            neighbor
                ?.querySelector<HTMLElement>("[data-song-menu]")
                ?.focus({ preventScroll: true });
            onRemove?.();
        },
    };
}

// Easier to tap than it looks: the area around the icon counts too.
function MenuButton({
    vertical,
    ...props
}: React.ComponentProps<typeof Button> & { vertical?: boolean }) {
    return (
        <Button
            variant="ghost"
            size="icon-sm"
            data-song-menu=""
            className="relative text-muted-foreground after:absolute after:-inset-2"
            {...props}
        >
            {vertical ? <EllipsisVerticalIcon /> : <EllipsisIcon />}
        </Button>
    );
}

function SongDropdown({ track, vertical, onAddToQueue, onRemove }: MenuProps) {
    const { buttonRef, startRemoving, onOpenChangeComplete } =
        useRemoveOnceClosed(onRemove);

    return (
        <DropdownMenu onOpenChangeComplete={onOpenChangeComplete}>
            <DropdownMenuTrigger
                ref={buttonRef}
                render={<MenuButton vertical={vertical} />}
                aria-label={`More options for ${track.title}`}
            />
            <DropdownMenuContent align="end" className="w-auto">
                <DropdownMenuItem onClick={onAddToQueue}>
                    <ListPlusIcon />
                    Add to queue
                </DropdownMenuItem>
                <DropdownMenuSub>
                    <DropdownMenuSubTrigger>
                        <CirclePlusIcon />
                        Add to playlist
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent className="max-w-64">
                        <PlaylistMenuItems track={track} />
                    </DropdownMenuSubContent>
                </DropdownMenuSub>
                {onRemove && (
                    <DropdownMenuItem onClick={startRemoving}>
                        <CircleMinusIcon />
                        Remove from this playlist
                    </DropdownMenuItem>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

function SongDrawer({ track, vertical, onAddToQueue, onRemove }: MenuProps) {
    const [open, setOpen] = useState(false);
    const { buttonRef, startRemoving, onOpenChangeComplete } =
        useRemoveOnceClosed(onRemove);

    return (
        <Drawer
            open={open}
            onOpenChange={setOpen}
            onOpenChangeComplete={onOpenChangeComplete}
            showSwipeHandle
        >
            <DrawerTrigger
                ref={buttonRef}
                render={<MenuButton vertical={vertical} />}
                aria-label={`More options for ${track.title}`}
            />
            <DrawerContent>
                <SongDrawerHeader
                    track={track}
                    title={<SongName track={track} />}
                    description={[
                        ...track.mainArtists,
                        ...track.featuredArtists,
                    ].join(", ")}
                />
                <SongDrawerActions>
                    <SongDrawerAction
                        onClick={() => {
                            onAddToQueue();
                            setOpen(false);
                        }}
                    >
                        <ListPlusIcon />
                        Add to queue
                    </SongDrawerAction>
                    <AddToPlaylistDrawer
                        track={track}
                        onDone={() => setOpen(false)}
                        render={<SongDrawerAction />}
                    >
                        <CirclePlusIcon />
                        Add to playlist
                    </AddToPlaylistDrawer>
                    {onRemove && (
                        <SongDrawerAction
                            onClick={() => {
                                startRemoving();
                                setOpen(false);
                            }}
                        >
                            <CircleMinusIcon />
                            Remove from this playlist
                        </SongDrawerAction>
                    )}
                </SongDrawerActions>
            </DrawerContent>
        </Drawer>
    );
}
