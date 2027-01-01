"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { announceChange, playlistStore } from "@/hooks/use-playlists";
import { playlistHref } from "@/lib/playlists";
import type { Track } from "@/models/track";

const MAX_NAME_LENGTH = 100;

const dialog = DialogPrimitive.createHandle<Track | null>();

// With a song, the new playlist starts with it.
export function openNewPlaylist(song: Track | null = null) {
    dialog.openWithPayload(song);
}

// Rendered once for the whole site. The menus that open it close when they do.
export function NewPlaylistDialog() {
    return (
        <Dialog handle={dialog}>
            {({ payload: song }) => (
                <DialogContent>
                    <NewPlaylistForm song={song ?? null} />
                </DialogContent>
            )}
        </Dialog>
    );
}

function NewPlaylistForm({ song }: { song: Track | null }) {
    const router = useRouter();
    const inputId = useId();
    const [text, setText] = useState("");
    const name = text.trim();

    function create(event: React.SubmitEvent) {
        event.preventDefault();
        if (!name) return;
        const { playlist, saved } = playlistStore.create(
            name,
            song ? [song.id] : [],
        );
        dialog.close();
        if (song) return announceChange(saved, `Added to ${name}`);
        announceChange(saved);
        router.push(playlistHref(playlist.id));
    }

    return (
        <form onSubmit={create} className="contents">
            <DialogHeader>
                <DialogTitle>New playlist</DialogTitle>
                <DialogDescription>
                    Playlists are saved only in this browser. Clearing your
                    browser data deletes them.
                </DialogDescription>
            </DialogHeader>
            {/* Safari ignores autoComplete="off", and offers to fill in people's own names if
                the label or placeholder has the word "name" in it. */}
            <label htmlFor={inputId} className="sr-only">
                Playlist
            </label>
            <Input
                id={inputId}
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder="My playlist"
                maxLength={MAX_NAME_LENGTH}
                autoComplete="off"
                className="h-10"
            />
            <DialogFooter>
                <DialogClose render={<Button variant="outline" />}>
                    Cancel
                </DialogClose>
                <Button type="submit" disabled={!name}>
                    Create
                </Button>
            </DialogFooter>
        </form>
    );
}
