"use client";

import { use, useSyncExternalStore } from "react";
import { browser } from "react-dom";
import { toast } from "@/components/ui/toast";
import { createPlaylistStore } from "@/lib/playlist-store";
import type { Playlist } from "@/models/playlist";

export const playlistStore = createPlaylistStore();

// Browsers send this to the other tabs, not to the one that made the change.
if (typeof window !== "undefined")
    window.addEventListener("storage", playlistStore.refresh);

// Playlists aren't known when the site is built, so anything that shows them on page load
// needs a <Suspense> around it.
export function usePlaylists(): Playlist[] {
    use(browser("Playlists are saved in the browser."));
    return useSyncExternalStore(playlistStore.subscribe, playlistStore.get);
}

// Call after every change, so that one that couldn't be saved never goes unnoticed.
export function announceChange(
    saved: boolean,
    message?: string,
    undo?: () => void,
) {
    if (!saved)
        toast.add({
            type: "error",
            title: "Couldn't save your playlists",
            description: "This change will be lost when you reload the page.",
        });
    else if (message) {
        const id = toast.add({
            title: message,
            actionProps: undo && {
                children: "Undo",
                onClick() {
                    toast.close(id);
                    undo();
                },
            },
        });
    }
}
