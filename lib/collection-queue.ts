import { shuffle } from "@/lib/shuffle";
import type { Collection } from "@/models/collection";
import type { Track } from "@/models/track";

// A collection that is playing, and the order its songs play in.
export type CollectionQueue = {
    collection: Collection;
    order: Track[];
    // The place of the current song. If that song is removed from the collection, it stays in
    // the order until another one starts.
    index: number;
    shuffled: boolean;
};

// Songs are compared by ID, as each page has its own copies of them.
function indexIn(songs: Track[], song: Track): number {
    return songs.findIndex(({ id }) => id === song.id);
}

function onlyIn(others: Track[], songs: Track[]): Track[] {
    return songs.filter((song) => indexIn(others, song) !== -1);
}

function sameOrder(a: Track[], b: Track[]): boolean {
    return a.length === b.length && a.every(({ id }, i) => id === b[i].id);
}

// The collection's own order. If the current song isn't part of it anymore, it goes right
// before the first of the songs after it that still is.
function inOwnOrder(
    collection: Collection,
    current: Track,
    after: Track[],
): CollectionQueue {
    const { tracks } = collection;
    const index = indexIn(tracks, current);
    if (index !== -1)
        return { collection, order: tracks, index, shuffled: false };
    const [next] = onlyIn(tracks, after);
    const place = next ? indexIn(tracks, next) : tracks.length;
    return {
        collection,
        order: tracks.toSpliced(place, 0, current),
        index: place,
        shuffled: false,
    };
}

export function queueFrom(
    collection: Collection,
    song: Track,
    shuffled: boolean,
): CollectionQueue {
    const { tracks } = collection;
    if (!shuffled) return inOwnOrder(collection, song, tracks);
    const rest = tracks.filter(({ id }) => id !== song.id);
    return { collection, order: [song, ...shuffle(rest)], index: 0, shuffled };
}

export function queueAll(
    collection: Collection,
    shuffled: boolean,
): CollectionQueue {
    const { tracks } = collection;
    const order = shuffled ? shuffle(tracks) : tracks;
    return { collection, order, index: 0, shuffled };
}

// What is left of the collection, going around once more if it repeats. That round ends with
// the current song, which is kept apart because it always comes last.
export function songsAfter(
    { collection, order, index }: CollectionQueue,
    wraps: boolean,
): { remaining: Track[]; again: Track | null } {
    const rest = order.slice(index + 1);
    if (!wraps) return { remaining: rest, again: null };
    const [again = null] = onlyIn(collection.tracks, [order[index]]);
    return { remaining: [...rest, ...order.slice(0, index)], again };
}

export function withSongsAfter(
    queue: CollectionQueue,
    songs: Track[],
    wraps: boolean,
): CollectionQueue {
    const { order, index } = queue;
    const unplayed = order.slice(index + 1);
    const end = songs.findLastIndex((song) => unplayed.includes(song)) + 1;
    const before = wraps ? songs.slice(end) : order.slice(0, index);
    return {
        ...queue,
        order: [...before, order[index], ...songs.slice(0, end)],
        index: before.length,
    };
}

// Carries on with a collection that was changed, without touching the current song. A new
// order is followed, unless shuffle is on. Adding or removing songs keeps an order that was
// made by shuffle or in Up next, and added songs go last.
export function withCollection(
    queue: CollectionQueue,
    collection: Collection,
): CollectionQueue {
    const { order, index, shuffled } = queue;
    const { tracks } = collection;
    const old = queue.collection.tracks;
    const current = order[index];
    const inOrder = sameOrder(onlyIn(old, order), old);
    const moved = !sameOrder(onlyIn(tracks, old), onlyIn(old, tracks));
    if (!shuffled && (inOrder || moved))
        return inOwnOrder(collection, current, order.slice(index + 1));

    const kept = onlyIn([...tracks, current], order);
    const added = tracks.filter((song) => indexIn(order, song) === -1);
    return {
        ...queue,
        collection,
        order: [...kept, ...added],
        index: indexIn(kept, current),
    };
}

// A song that was removed while it was playing is left behind.
export function withCurrent(
    queue: CollectionQueue,
    index: number,
): CollectionQueue {
    const song = queue.order[index];
    const order = onlyIn([...queue.collection.tracks, song], queue.order);
    return { ...queue, order, index: indexIn(order, song) };
}
