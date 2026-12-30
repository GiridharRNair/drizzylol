import { beforeEach, expect, test } from "vitest";
import { getTracks } from "@/lib/catalog";
import { createSearch } from "@/lib/search";
import { stubCatalog } from "./fixtures/stub-catalog";
import { rawTracks } from "./fixtures/tracks";

let search: (query: string) => string[];

beforeEach(async () => {
    stubCatalog(rawTracks);
    const searchTracks = createSearch(await getTracks());
    search = (query) => searchTracks(query).map((track) => track.name);
});

test.each(["", "   ", "!?"])("'%s' returns every song", (query) => {
    expect(search(query)).toHaveLength(rawTracks.length);
});

test.each([
    ["the start of a word", "north", "Northern Lights"],
    ["any letter case", "NORTHERN", "Northern Lights"],
    ["a version", "v2", "Night Drive"],
    ["an era", "views", "Northern Lights"],
    ["a name without its accent", "renee", "Closer Than Before"],
    ["a title without its apostrophe", "dont", "Don't Look Down"],
    ["a title with a curly apostrophe", "don’t", "Don't Look Down"],
    ["a missing letter", "nothern", "Northern Lights"],
    ["two swapped letters", "ngiht", "Night Drive"],
    ["words from the artist and title together", "marlo gold", "Gold Coast"],
])("matches %s", (_, query, name) => {
    expect(search(query)).toEqual([name]);
});

test.each([
    ["nonsense", "zzzz"],
    ["letters from the middle of a word (Closer)", "lose"],
    ["a typo at the start of a longer word (Certified)", "carti"],
    ["a typo in a word under five letters (Gold)", "glod"],
    ["two typos in one word (Northern)", "nothen"],
    ["a query where only some words match", "gold zzzz"],
])("doesn't match %s", (_, query) => {
    expect(search(query)).toEqual([]);
});

test("ranks title matches above artists, and artists above eras", () => {
    expect(search("scorpion")).toEqual([
        "Scorpion Sting",
        "Quiet Hours",
        "Blue Room",
    ]);
});
