import type { Collection } from "@/models/collection";
import type { Playlist } from "@/models/playlist";
import type { Track } from "@/models/track";

const COVERS_IN_GRID = 4;
const COLLECTION_ID_PREFIX = "playlist:";

export function playlistHref(id: string): string {
    return `/playlists?id=${encodeURIComponent(id)}`;
}

export function playlistCollectionId(id: string): string {
    return COLLECTION_ID_PREFIX + id;
}

// The ID of the playlist that a collection is, or null if it isn't one.
export function playlistIdOf({ id }: Collection): string | null {
    return id.startsWith(COLLECTION_ID_PREFIX)
        ? id.slice(COLLECTION_ID_PREFIX.length)
        : null;
}

// Songs that are no longer on the site are left out.
export function playlistCollection(
    { id, name, songIds }: Playlist,
    catalog: Track[],
): Collection {
    const tracks = new Map(catalog.map((track) => [track.id, track]));
    return {
        id: playlistCollectionId(id),
        name,
        tracks: songIds.flatMap((songId) => tracks.get(songId) ?? []),
    };
}

// The covers of the first four songs, or only the first one's if there are fewer.
export function playlistCovers(tracks: Track[]): string[] {
    const count = tracks.length < COVERS_IN_GRID ? 1 : COVERS_IN_GRID;
    return tracks.slice(0, count).map((track) => track.cover);
}
