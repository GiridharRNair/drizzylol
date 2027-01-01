"use client";

import { usePlayer } from "@/components/player-provider";
import { playlistStore } from "@/hooks/use-playlists";
import { playlistCollection, playlistCollectionId } from "@/lib/playlists";
import type { Track } from "@/models/track";

// Changes to a playlist that the player follows if it is playing it. Like the store's, they
// return whether the change was saved.
export function usePlaylistEdits() {
    const { updateCollection } = usePlayer();

    // The player has its own copy, made of the songs it knows and any given here.
    function follow(id: string, saved: boolean, songs: Track[] = []): boolean {
        const playlist = playlistStore.get().find((other) => other.id === id);
        if (playlist)
            updateCollection(playlistCollectionId(id), ({ tracks }) =>
                playlistCollection(playlist, [...tracks, ...songs]),
            );
        return saved;
    }

    return {
        rename: (id: string, name: string) =>
            follow(id, playlistStore.rename(id, name)),
        addSong: (id: string, song: Track, index?: number) =>
            follow(id, playlistStore.addSong(id, song.id, index), [song]),
        removeSong: (id: string, song: Track) =>
            follow(id, playlistStore.removeSong(id, song.id)),
        reorder: (id: string, songs: Track[]) =>
            follow(
                id,
                playlistStore.reorder(
                    id,
                    songs.map((song) => song.id),
                ),
                songs,
            ),
    };
}
