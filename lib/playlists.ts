import type { Collection } from "@/models/collection";
import type { Playlist } from "@/models/playlist";
import type { Track } from "@/models/track";

const COVERS_IN_GRID = 4;

export function playlistHref(id: string): string {
    return `/playlists?id=${encodeURIComponent(id)}`;
}

export function playlistCollectionId(id: string): string {
    return `playlist:${id}`;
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
