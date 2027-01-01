import { describe, expect, test } from "vitest";
import {
    queueAll,
    queueFrom,
    songsAfter,
    withCollection,
    withCurrent,
    withSongsAfter,
    type CollectionQueue,
} from "@/lib/collection-queue";
import type { Collection } from "@/models/collection";
import type { Track } from "@/models/track";

// Each letter is a song. They are new objects every time, as on different pages.
function playlist(letters: string): Collection {
    const tracks = [...letters].map((id) => ({ id }) as Track);
    return { id: "playlist:gym", name: "Gym", tracks };
}

function letters(tracks: Track[]): string {
    return tracks.map(({ id }) => id).join("");
}

// The order, with the current song in brackets.
function show({ order, index }: CollectionQueue): string {
    return order.map(({ id }, i) => (i === index ? `[${id}]` : id)).join("");
}

function playing(songs: string, current: string): CollectionQueue {
    const collection = playlist(songs);
    const song = collection.tracks.find(({ id }) => id === current)!;
    return queueFrom(collection, song, false);
}

// An order that isn't the playlist's own.
function inOrder(
    order: string,
    queue: CollectionQueue,
    shuffled: boolean,
): CollectionQueue {
    const current = queue.order[queue.index].id;
    const { tracks } = queue.collection;
    return {
        ...queue,
        order: [...order].map((id) => tracks.find((song) => song.id === id)!),
        index: order.indexOf(current),
        shuffled,
    };
}

describe("a playlist that is changed while it plays", () => {
    test.each([
        ["a song is added", "ABCDE", "A[B]CDE"],
        ["a song is put back between others", "AXBCYD", "AX[B]CYD"],
        ["a song that is still to come is removed", "ABD", "A[B]D"],
        ["a song that has played is removed", "BCD", "[B]CD"],
        ["the order changes", "DCBA", "DC[B]A"],
        ["the current song is removed", "ACD", "A[B]CD"],
        ["the current song and the next one are removed", "AD", "A[B]D"],
        ["the current song and all after it are removed", "A", "A[B]"],
        ["every song is removed", "", "[B]"],
    ])("follows it when %s", (_, songs, expected) => {
        const queue = withCollection(playing("ABCD", "B"), playlist(songs));
        expect(show(queue)).toBe(expected);
        expect(letters(queue.collection.tracks)).toBe(songs);
    });

    for (const [made, shuffled] of [
        ["by shuffle", true],
        ["in Up next", false],
    ] as const) {
        test.each([
            ["a song is added", "ABCDE", "D[B]ACE"],
            ["a song is removed", "ABD", "D[B]A"],
            ["the current song is removed", "ACD", "D[B]AC"],
        ])(`keeps an order made ${made} when %s`, (_, songs, expected) => {
            const queue = inOrder("DBAC", playing("ABCD", "B"), shuffled);
            expect(show(withCollection(queue, playlist(songs)))).toBe(expected);
        });
    }

    test("a new order replaces one made in Up next, but not one made by shuffle", () => {
        const change = (shuffled: boolean) =>
            show(
                withCollection(
                    inOrder("DBAC", playing("ABCD", "B"), shuffled),
                    playlist("CBDA"),
                ),
            );
        expect(change(false)).toBe("C[B]DA");
        expect(change(true)).toBe("D[B]AC");
    });

    test("a new name doesn't change the order", () => {
        const queue = inOrder("DBAC", playing("ABCD", "B"), false);
        const renamed = { ...playlist("ABCD"), name: "Leg day" };
        const changed = withCollection(queue, renamed);
        expect(show(changed)).toBe("D[B]AC");
        expect(changed.collection.name).toBe("Leg day");
    });

    test("changes add up, and putting the current song back undoes its removal", () => {
        let queue = playing("ABCD", "B");
        queue = withCollection(queue, playlist("ACD"));
        queue = withCollection(queue, playlist("DAC"));
        expect(show(queue)).toBe("DA[B]C");
        queue = withCollection(queue, playlist("DABC"));
        expect(show(queue)).toBe("DA[B]C");
        expect(songsAfter(queue, true).again?.id).toBe("B");
    });
});

describe("a song that was removed while it is playing", () => {
    const queue = withCollection(playing("ABCD", "B"), playlist("ACD"));

    test("doesn't come around again with repeat", () => {
        const { remaining, again } = songsAfter(queue, true);
        expect(letters(remaining)).toBe("CDA");
        expect(again).toBeNull();
    });

    test("is left behind once another one starts", () => {
        expect(show(withCurrent(queue, queue.index + 1))).toBe("A[C]D");
        expect(show(withCurrent(queue, queue.index - 1))).toBe("[A]CD");
    });

    test("keeps playing when shuffle is turned on or off, with every song after it", () => {
        const current = queue.order[queue.index];
        const on = queueFrom(queue.collection, current, true);
        expect(on.order[on.index].id).toBe("B");
        expect(letters(on.order.slice(1)).split("").toSorted()).toEqual([
            "A",
            "C",
            "D",
        ]);
        const off = queueFrom(queue.collection, current, false);
        expect(show(off)).toBe("[B]ACD");
    });

    test("has nothing after it if the playlist is empty", () => {
        const empty = withCollection(queue, playlist(""));
        expect(songsAfter(empty, true)).toEqual({ remaining: [], again: null });
    });
});

describe("the songs that are left", () => {
    test("go around once more with repeat, ending with the current song", () => {
        const queue = playing("ABCD", "B");
        expect(letters(songsAfter(queue, false).remaining)).toBe("CD");
        expect(songsAfter(queue, false).again).toBeNull();
        expect(letters(songsAfter(queue, true).remaining)).toBe("CDA");
        expect(songsAfter(queue, true).again?.id).toBe("B");
    });

    test("can be given another order", () => {
        const queue = playing("ABCD", "B");
        const [c, d] = songsAfter(queue, false).remaining;
        expect(show(withSongsAfter(queue, [d, c], false))).toBe("A[B]DC");
    });

    test("are all of them when the whole collection is played", () => {
        expect(show(queueAll(playlist("ABC"), false))).toBe("[A]BC");
        const shuffled = queueAll(playlist("ABC"), true);
        expect(shuffled.index).toBe(0);
        expect(letters(shuffled.order).split("").toSorted()).toEqual([
            "A",
            "B",
            "C",
        ]);
    });
});
