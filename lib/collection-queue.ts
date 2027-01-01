import { shuffle } from "@/lib/shuffle";
import type { Collection } from "@/models/collection";
import type { Track } from "@/models/track";

export type CollectionQueue = {
    collection: Collection;
    order: Track[];
    index: number;
};

export function queueFrom(
    collection: Collection,
    song: Track,
    shuffled: boolean,
): CollectionQueue {
    const { tracks } = collection;
    if (!shuffled)
        return { collection, order: tracks, index: tracks.indexOf(song) };
    const rest = tracks.filter((other) => other !== song);
    return { collection, order: [song, ...shuffle(rest)], index: 0 };
}

// What is left of the collection, going around once more if it repeats.
export function songsAfter(
    { order, index }: CollectionQueue,
    wraps: boolean,
): Track[] {
    const rest = order.slice(index + 1);
    return wraps ? [...rest, ...order.slice(0, index + 1)] : rest;
}

export function withSongsAfter(
    { collection, order, index }: CollectionQueue,
    songs: Track[],
    wraps: boolean,
): CollectionQueue {
    const unplayed = order.slice(index + 1);
    const end = songs.findLastIndex((song) => unplayed.includes(song)) + 1;
    const before = wraps ? songs.slice(end) : order.slice(0, index);
    return {
        collection,
        order: [...before, order[index], ...songs.slice(0, end)],
        index: before.length,
    };
}

// The current song and the order of the songs after it stay as they are. Only handles added
// songs so far, which go last.
export function withTracks(
    { collection, order, index }: CollectionQueue,
    tracks: Track[],
): CollectionQueue {
    const known = new Set(collection.tracks.map((track) => track.id));
    const added = tracks.filter((track) => !known.has(track.id));
    return {
        collection: { ...collection, tracks },
        order: [...order, ...added],
        index,
    };
}
