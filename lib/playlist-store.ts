import type { Playlist } from "@/models/playlist";

const KEY = "playlists";
const VERSION = 1;

type Saved = { version: number; playlists: Playlist[] };

function isPlaylist(value: unknown): value is Playlist {
    const { id, name, songIds } = (value ?? {}) as Partial<Playlist>;
    return (
        typeof id === "string" &&
        typeof name === "string" &&
        Array.isArray(songIds) &&
        songIds.every((songId) => typeof songId === "string")
    );
}

// Returns null if storage can't be used: it is blocked, or a newer version of the site has
// saved playlists in a way this one would overwrite.
function read(): Playlist[] | null {
    let text: string | null;
    try {
        text = localStorage.getItem(KEY);
    } catch {
        return null;
    }
    if (text === null) return [];
    try {
        const { version, playlists }: Saved = JSON.parse(text);
        return version > VERSION ? null : playlists.filter(isPlaylist);
    } catch {
        return [];
    }
}

function write(playlists: Playlist[]): boolean {
    const saved: Saved = { version: VERSION, playlists };
    try {
        localStorage.setItem(KEY, JSON.stringify(saved));
        return true;
    } catch {
        return false;
    }
}

// crypto.randomUUID() is missing on http:// addresses, such as the dev server on a phone.
function createId(): string {
    return Array.from(crypto.getRandomValues(new Uint8Array(8)), (byte) =>
        byte.toString(16).padStart(2, "0"),
    ).join("");
}

// The only thing that reads and writes the saved playlists. Changes return whether they
// were saved; if not, they still last until the page is reloaded.
export function createPlaylistStore() {
    const listeners = new Set<() => void>();
    let playlists: Playlist[] | null = null;
    // Whether this tab has changes that couldn't be saved.
    let unsaved = false;

    function get(): Playlist[] {
        return (playlists ??= read() ?? []);
    }

    function set(next: Playlist[]) {
        playlists = next;
        for (const listener of listeners) listener();
    }

    function update(change: (playlists: Playlist[]) => Playlist[]): boolean {
        // Read again, so changes saved by other tabs aren't overwritten.
        const saved = read();
        const next = change(saved && !unsaved ? saved : get());
        unsaved = !saved || !write(next);
        set(next);
        return !unsaved;
    }

    function edit(
        id: string,
        change: (playlist: Playlist) => Playlist,
    ): boolean {
        return update((playlists) =>
            playlists.map((playlist) =>
                playlist.id === id ? change(playlist) : playlist,
            ),
        );
    }

    return {
        get,
        subscribe(listener: () => void) {
            listeners.add(listener);
            return () => {
                listeners.delete(listener);
            };
        },
        // Picks up changes saved by other tabs.
        refresh() {
            const saved = read();
            if (saved && !unsaved) set(saved);
        },
        create(name: string, songIds: string[] = []) {
            const playlist: Playlist = { id: createId(), name, songIds };
            const saved = update((playlists) => [...playlists, playlist]);
            return { playlist, saved };
        },
        remove(id: string): boolean {
            return update((playlists) =>
                playlists.filter((playlist) => playlist.id !== id),
            );
        },
        rename(id: string, name: string): boolean {
            return edit(id, (playlist) => ({ ...playlist, name }));
        },
        // Goes last, unless a place is given.
        addSong(id: string, songId: string, index = Infinity): boolean {
            return edit(id, (playlist) =>
                playlist.songIds.includes(songId)
                    ? playlist
                    : {
                          ...playlist,
                          songIds: playlist.songIds.toSpliced(index, 0, songId),
                      },
            );
        },
        removeSong(id: string, songId: string): boolean {
            return edit(id, (playlist) => ({
                ...playlist,
                songIds: playlist.songIds.filter((other) => other !== songId),
            }));
        },
        // Only the given songs trade places. Others stay where they are, such as songs that
        // are no longer on the site, or that another tab has just added.
        reorder(id: string, songIds: string[]): boolean {
            return edit(id, (playlist) => {
                const moved = songIds.filter((songId) =>
                    playlist.songIds.includes(songId),
                );
                let next = 0;
                return {
                    ...playlist,
                    songIds: playlist.songIds.map((songId) =>
                        moved.includes(songId) ? moved[next++] : songId,
                    ),
                };
            });
        },
    };
}
