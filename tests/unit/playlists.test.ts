import { beforeEach, describe, expect, test } from "vitest";
import { getTracks } from "@/lib/catalog";
import { playlistCollection, playlistCovers } from "@/lib/playlists";
import type { Track } from "@/models/track";
import { stubCatalog } from "./fixtures/stub-catalog";
import { rawTracks } from "./fixtures/tracks";

let catalog: Track[];

beforeEach(async () => {
    stubCatalog(rawTracks);
    catalog = await getTracks();
});

test("a playlist has its songs in order, without ones that are no longer on the site", () => {
    const collection = playlistCollection(
        {
            id: "gym",
            name: "Gym",
            songIds: ["night-drive", "taken-down", "blue-room"],
        },
        catalog,
    );
    expect(collection).toMatchObject({ id: "playlist:gym", name: "Gym" });
    expect(collection.tracks.map(({ id }) => id)).toEqual([
        "night-drive",
        "blue-room",
    ]);
});

describe("covers", () => {
    function covers(...names: string[]) {
        const [track] = catalog;
        return playlistCovers(names.map((cover) => ({ ...track, cover })));
    }

    test.each([
        ["the first four songs fill the grid", "abcde", "abcd"],
        ["songs that share a cover each count", "aabcd", "aabc"],
        ["with fewer songs, only the first is shown", "abc", "a"],
        ["an empty playlist has none", "", ""],
    ])("%s", (_, songs, shown) => {
        expect(covers(...songs)).toEqual([...shown]);
    });
});
