"use client";

import { useState } from "react";
import {
    CheckIcon,
    CirclePlusIcon,
    ListMusicIcon,
    PlusIcon,
} from "lucide-react";
import { IconSquare } from "@/components/icon-square";
import { openNewPlaylist } from "@/components/new-playlist-dialog";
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
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    announceChange,
    playlistStore,
    usePlaylists,
} from "@/hooks/use-playlists";
import { playlistCollectionId } from "@/lib/playlists";
import type { Playlist } from "@/models/playlist";
import type { Track } from "@/models/track";

function useAddTo(track: Track) {
    const { updateTracks } = usePlayer();
    return ({ id, name }: Playlist) => {
        const saved = playlistStore.addSong(id, track.id);
        updateTracks(playlistCollectionId(id), (tracks) => [...tracks, track]);
        announceChange(saved, `Added to ${name}`);
    };
}

// For a menu of its own, or a submenu.
export function PlaylistMenuItems({ track }: { track: Track }) {
    const playlists = usePlaylists();
    const addTo = useAddTo(track);

    return (
        <>
            {playlists.map((playlist) => {
                const added = playlist.songIds.includes(track.id);
                return (
                    <DropdownMenuCheckboxItem
                        key={playlist.id}
                        checked={added}
                        disabled={added}
                        closeOnClick
                        className="gap-2"
                        onClick={() => addTo(playlist)}
                    >
                        <IconSquare className="size-7">
                            <ListMusicIcon />
                        </IconSquare>
                        <span className="truncate">{playlist.name}</span>
                    </DropdownMenuCheckboxItem>
                );
            })}
            <DropdownMenuItem
                className="gap-2"
                onClick={() => openNewPlaylist(track)}
            >
                <IconSquare className="size-7">
                    <PlusIcon />
                </IconSquare>
                New playlist
            </DropdownMenuItem>
        </>
    );
}

// The next song can start while a menu or drawer is open, so it keeps the song it was
// opened for.
export function AddToPlaylistMenu({ track }: { track: Track }) {
    const [song, setSong] = useState(track);

    return (
        <DropdownMenu onOpenChange={(open) => open && setSong(track)}>
            <DropdownMenuTrigger
                render={
                    <Button
                        variant="ghost"
                        size="icon-sm"
                        className="rounded-full text-muted-foreground"
                    />
                }
                aria-label="Add to playlist"
            >
                <CirclePlusIcon />
            </DropdownMenuTrigger>
            <DropdownMenuContent side="top" className="w-auto max-w-64">
                <PlaylistMenuItems track={song} />
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

export function AddToPlaylistDrawer({
    track,
    onDone,
    ...triggerProps
}: React.ComponentProps<typeof DrawerTrigger> & {
    track: Track;
    onDone?: () => void;
}) {
    const [open, setOpen] = useState(false);
    const [song, setSong] = useState(track);

    return (
        <Drawer
            open={open}
            onOpenChange={(open) => {
                setOpen(open);
                if (open) setSong(track);
            }}
            showSwipeHandle
        >
            <DrawerTrigger {...triggerProps} />
            <DrawerContent>
                <SongDrawerHeader
                    track={song}
                    title="Add to playlist"
                    description={<SongName track={song} />}
                />
                <PlaylistActions
                    track={song}
                    onDone={() => {
                        setOpen(false);
                        onDone?.();
                    }}
                />
            </DrawerContent>
        </Drawer>
    );
}

function PlaylistActions({
    track,
    onDone,
}: {
    track: Track;
    onDone: () => void;
}) {
    const playlists = usePlaylists();
    const addTo = useAddTo(track);

    return (
        <SongDrawerActions>
            {playlists.map((playlist) => {
                const added = playlist.songIds.includes(track.id);
                return (
                    <SongDrawerAction
                        key={playlist.id}
                        disabled={added}
                        aria-pressed={added}
                        className="gap-3"
                        onClick={() => {
                            addTo(playlist);
                            onDone();
                        }}
                    >
                        <IconSquare>
                            <ListMusicIcon />
                        </IconSquare>
                        <span className="truncate">{playlist.name}</span>
                        {added && <CheckIcon className="ml-auto" />}
                    </SongDrawerAction>
                );
            })}
            <SongDrawerAction
                className="gap-3"
                onClick={() => {
                    onDone();
                    openNewPlaylist(track);
                }}
            >
                <IconSquare>
                    <PlusIcon />
                </IconSquare>
                New playlist
            </SongDrawerAction>
        </SongDrawerActions>
    );
}
