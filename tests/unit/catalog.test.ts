import { existsSync } from "node:fs";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { getEra, getEraCounts, getTracks } from "@/lib/catalog";
import { eraImage } from "@/lib/era-image";
import { ERAS } from "@/lib/eras";
import { IMAGE_SIZES, sized } from "@/lib/image";
import { stubCatalog } from "./fixtures/stub-catalog";
import { badCoverTrack, rawTracks, unknownEraTrack } from "./fixtures/tracks";

beforeEach(() => stubCatalog(rawTracks));

async function getTrack(id: string) {
    const track = (await getTracks()).find((track) => track.id === id);
    if (!track) throw new Error(`No track "${id}" in the fake catalog`);
    return track;
}

async function namesInEra(slug: string) {
    const era = await getEra(slug);
    return era?.tracks.map((track) => track.name);
}

describe("track details", () => {
    // The title is the track name, plus any featured artists.
    test.each([
        ["northern-lights", "Northern Lights"],
        ["closer-than-before", "Closer Than Before (feat. Renée Vale)"],
        [
            "night-drive",
            "Night Drive (feat. Marlo Finch, Juno Bell & Theo Park) [V2]",
        ],
    ])("%s has the title %s", async (id, title) => {
        expect((await getTrack(id)).title).toBe(title);
    });

    // The subtitle is the main artists, leaving out Drake when he's solo.
    test.each([
        ["northern-lights", ""],
        ["closer-than-before", "feat. Renée Vale"],
        ["gold-coast", "Drake & Marlo Finch"],
        ["scorpion-sting", "Marlo Finch · feat. Drake"],
    ])(
        "%s has the subtitle '%s', leaving out Drake when solo",
        async (id, subtitle) => {
            expect((await getTrack(id)).subtitle).toBe(subtitle);
        },
    );

    // The duration is the track length in minutes and seconds, rounded up.
    test.each([
        ["northern-lights", "0:59"],
        ["night-drive", "1:00"],
    ])("%s has the duration %s", async (id, duration) => {
        expect((await getTrack(id)).duration).toBe(duration);
    });
});

describe("eras", () => {
    test("different spellings of an era share one page, sorted by title", async () => {
        expect(await namesInEra("nothing-was-the-same")).toEqual([
            "First Light",
            "Second Wind",
        ]);
    });

    test("songs are sorted by date, with undated ones first", async () => {
        expect(await namesInEra("if-youre-reading-this-its-too-late")).toEqual([
            "Basement Tape",
            "Don't Look Down",
            "Cold Front",
        ]);
    });

    test("a slug that isn't an era returns null", async () => {
        expect(await getEra("not-a-real-era")).toBeNull();
    });

    test("counts cover every song", async () => {
        expect(await getEraCounts()).toEqual({
            "certified-lover-boy": 1,
            "if-youre-reading-this-its-too-late": 3,
            loosies: 2,
            "more-life": 1,
            "nothing-was-the-same": 2,
            scorpion: 1,
            "take-care": 1,
            views: 1,
        });
    });

    // Checks that each era has artwork in every size
    test.each(ERAS)("$name has artwork in every size", ({ slug }) => {
        for (const size of IMAGE_SIZES) {
            const file = `public${sized(eraImage(slug), size)}`;
            expect(existsSync(file), `${file} is missing`).toBe(true);
        }
    });
});

describe("bad data fails the build", () => {
    test("when tracks.json can't be fetched", async () => {
        vi.stubGlobal(
            "fetch",
            async () => new Response("Not found", { status: 404 }),
        );
        await expect(getTracks()).rejects.toThrow("404");
    });

    test("when cover files don't follow the naming pattern", async () => {
        stubCatalog([...rawTracks, badCoverTrack]);
        await expect(getTracks()).rejects.toThrow("Wrong Cover");
    });

    test("when a song's era isn't in the era list", async () => {
        stubCatalog([...rawTracks, unknownEraTrack]);
        await expect(getTracks()).rejects.toThrow("Not a Real Era");
    });
});
