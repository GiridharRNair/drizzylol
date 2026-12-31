import { expect, test, type Locator, type Page } from "@playwright/test";
import { stubAudio, stubDownloads } from "./fixtures/audio";
import {
    currentTime,
    expectPlaying,
    isPaused,
    seekTo,
    songButton,
    startSong,
} from "./fixtures/player";

function songs(page: Page) {
    return page.getByRole("main").getByRole("listitem");
}

function titles(page: Page) {
    return songs(page).locator("p:first-child").allTextContents();
}

function player(page: Page) {
    const bar = page
        .locator("footer")
        .filter({ has: page.getByRole("group", { name: "Seek" }) });
    const button = (name: string | RegExp) => bar.getByRole("button", { name });
    return {
        title: bar.locator("p").first(),
        play: bar.getByRole("button", { name: "Play", exact: true }),
        shuffle: button("Shuffle"),
        previous: button("Previous"),
        next: button("Next"),
        repeat: button(/^Repeat/),
        queue: button("Queue"),
    };
}

async function openMenu(page: Page, index: number) {
    await songs(page)
        .nth(index)
        .getByRole("button", { name: /^More options for / })
        .click();
}

async function addToQueue(page: Page, ...indexes: number[]) {
    for (const index of indexes) {
        await openMenu(page, index);
        await page.getByRole("menuitem", { name: "Add to queue" }).click();
        await expect(page.getByRole("menu")).toHaveCount(0);
    }
}

async function addFromDrawer(page: Page, index: number) {
    await openMenu(page, index);
    const add = page.getByRole("button", { name: "Add to queue" });
    await add.tap();
    await expect(add).toHaveCount(0);
}

function upNextDialog(page: Page) {
    return page.getByRole("dialog", { name: "Up next" });
}

async function readUpNext(page: Page) {
    const dialog = upNextDialog(page);
    await expect(dialog).toBeVisible();
    const read = (name: string | RegExp) =>
        dialog
            .getByRole("list", { name })
            .getByRole("listitem")
            .locator("p:first-child")
            .allTextContents();
    const [current] = await read(/^(Now playing|Repeating)/);
    const queued = await read("Queue");
    const rest = await read(/^Next from /);
    return { current, queued, rest };
}

async function upNext(page: Page) {
    await player(page).queue.click();
    const shown = await readUpNext(page);
    await page.keyboard.press("Escape");
    await expect(upNextDialog(page)).toHaveCount(0);
    return shown;
}

// Skips through the next songs, checking that each is the one Up next had first.
async function expectUpNextToPlay(page: Page, skips: number) {
    const { next, title } = player(page);
    for (let skip = 0; skip < skips; skip++) {
        const { current, queued, rest } = await upNext(page);
        await expect(title).toHaveText(current);
        const [following] = [...queued, ...rest];
        await next.click();
        await expect(title).toHaveText(following);
    }
}

test.describe("on a desktop", () => {
    test.beforeEach(async ({ page }) => {
        await stubAudio(page);
        await page.goto("/era/views");
    });

    for (const view of ["grid", "list"] as const) {
        test(`a song can be added from the ${view} without interrupting the current one`, async ({
            page,
        }) => {
            if (view === "list")
                await page
                    .getByRole("button", { name: "Show as list" })
                    .click();
            const names = await titles(page);
            await startSong(page, 0);
            await seekTo(page, 10);
            await addToQueue(page, 2);

            await expect(
                page.getByRole("dialog", { name: "Added to queue" }),
            ).toBeVisible();
            await expectPlaying(page, 0);
            expect(await currentTime(page)).toBeGreaterThanOrEqual(10);
            expect((await upNext(page)).queued).toEqual([names[2]]);
        });
    }

    test("queued songs play in the order they were added, then the era continues", async ({
        page,
    }) => {
        const names = await titles(page);
        await startSong(page, 0);
        // The same song twice in a row, and one that is also next in the era.
        await addToQueue(page, 3, 3, 1);
        expect(await upNext(page)).toEqual({
            current: names[0],
            queued: [names[3], names[3], names[1]],
            rest: names.slice(1),
        });

        // One song ending by itself, then the rest by skipping.
        await seekTo(page, 29.5);
        await expectPlaying(page, 3);
        for (const queued of [[names[3], names[1]], [names[1]]]) {
            expect(await upNext(page)).toEqual({
                current: names[3],
                queued,
                rest: names.slice(1),
            });
            await player(page).next.click();
        }
        await expectPlaying(page, 1);
        await player(page).next.click();
        await expectPlaying(page, 1);
        expect(await upNext(page)).toEqual({
            current: names[1],
            queued: [],
            rest: names.slice(2),
        });
    });

    test("up next follows shuffle and repeat, even while a queued song plays", async ({
        page,
    }) => {
        const { next, repeat, shuffle } = player(page);
        const names = await titles(page);
        await startSong(page, 1);
        await addToQueue(page, 0, 0);
        await next.click();
        await expectPlaying(page, 0);

        await shuffle.click();
        const shuffled = await upNext(page);
        expect(shuffled.queued).toEqual([names[0]]);
        expect(shuffled.rest.toSorted()).toEqual(
            names.filter((name) => name !== names[1]).toSorted(),
        );
        await expectUpNextToPlay(page, 3);

        // Back in page order from the era's own song, not from the queued one.
        await startSong(page, 1);
        await addToQueue(page, 0);
        await next.click();
        await shuffle.click();
        expect((await upNext(page)).rest).toEqual(names.slice(2));

        // Repeating goes around once more, starting from the first song.
        await repeat.click();
        expect((await upNext(page)).rest).toEqual([
            ...names.slice(2),
            ...names.slice(0, 2),
        ]);
        await expectUpNextToPlay(page, names.length + 1);
    });

    test("next works on the last song while songs are queued, and playback stops after them", async ({
        page,
    }) => {
        const { next, play } = player(page);
        await startSong(page, -1);
        await expect(next).toBeDisabled();
        await player(page).queue.click();
        await expect(upNextDialog(page)).toContainText(
            "Nothing plays after this song.",
        );
        await page.keyboard.press("Escape");

        await addToQueue(page, 0);
        await expect(next).toBeEnabled();
        await next.click();
        await expectPlaying(page, 0);
        await expect(next).toBeDisabled();
        await seekTo(page, 29.5);
        await expect(play).toBeVisible();
        expect(await isPaused(page)).toBe(true);
    });

    test("queued songs don't come back with repeat all", async ({ page }) => {
        const { next, repeat } = player(page);
        const names = await titles(page);
        await startSong(page, -1);
        await repeat.click();
        await addToQueue(page, 2);

        await next.click();
        await expectPlaying(page, 2);
        for (let i = 0; i < names.length; i++) {
            await next.click();
            await expectPlaying(page, i);
        }
        await next.click();
        await expectPlaying(page, 0);
    });

    test("repeat one repeats the current song until next is pressed", async ({
        page,
    }) => {
        const { next, repeat } = player(page);
        const names = await titles(page);
        await startSong(page, 0);
        await repeat.click();
        await repeat.click();
        await expect(repeat).toHaveAccessibleName("Repeat: one");
        await addToQueue(page, 3);

        const expectRepeat = async (index: number) => {
            await seekTo(page, 29.5);
            await expect.poll(() => currentTime(page)).toBeLessThan(29);
            await expectPlaying(page, index);
        };
        await expectRepeat(0);
        expect((await upNext(page)).queued).toEqual([names[3]]);

        // A queued song repeats too, and then the era continues.
        await next.click();
        await expectPlaying(page, 3);
        await expectRepeat(3);
        await next.click();
        await expectPlaying(page, 1);
    });

    test("starting another song or era keeps the queued songs", async ({
        page,
    }) => {
        const names = await titles(page);
        await startSong(page, 0);
        await addToQueue(page, 2, 3);
        await startSong(page, 4);
        expect(await upNext(page)).toEqual({
            current: names[4],
            queued: [names[2], names[3]],
            rest: names.slice(5),
        });

        await page
            .getByRole("link", { name: /^Scorpion/ })
            .first()
            .click();
        await expect(
            page.getByRole("heading", { name: "Scorpion" }),
        ).toBeAttached();
        const others = await titles(page);
        await page
            .getByRole("button", { name: "Play Scorpion", exact: true })
            .click();
        await expectPlaying(page, 0);
        expect(await upNext(page)).toEqual({
            current: others[0],
            queued: [names[2], names[3]],
            rest: others.slice(1),
        });

        const { next, title } = player(page);
        for (const name of [names[2], names[3], others[1]]) {
            await next.click();
            await expect(title).toHaveText(name);
        }
    });

    test("adding a song starts it if nothing is playing", async ({ page }) => {
        const added = page.getByRole("dialog", { name: "Added to queue" });
        await addToQueue(page, 1);
        await expectPlaying(page, 1);
        await expect(added).toBeVisible();
        expect((await upNext(page)).queued).toEqual([]);

        // Playback has also run out once the last song has ended.
        await startSong(page, -1);
        await seekTo(page, 29.5);
        await expect(player(page).play).toBeVisible();
        await addToQueue(page, 2);
        await expectPlaying(page, 2);
    });

    test("adding a song leaves a paused song paused", async ({ page }) => {
        const names = await titles(page);
        await startSong(page, 0);
        await songButton(page, 0).click();
        await addToQueue(page, 2);

        expect(await isPaused(page)).toBe(true);
        expect(await upNext(page)).toMatchObject({
            current: names[0],
            queued: [names[2]],
        });
    });

    test("previous goes from a queued song back to where the era left off", async ({
        page,
    }) => {
        const { next, previous } = player(page);
        await startSong(page, 0);
        await addToQueue(page, 3);
        await next.click();
        await expectPlaying(page, 3);

        await seekTo(page, 10);
        await previous.click();
        await expectPlaying(page, 3);
        expect(await currentTime(page)).toBeLessThan(3);

        await previous.click();
        await expectPlaying(page, 0);
        await next.click();
        await expectPlaying(page, 1);
    });

    test("up next updates while it is open", async ({ page }) => {
        const names = await titles(page);
        await startSong(page, 0);
        await addToQueue(page, 3);
        await player(page).queue.click();
        expect((await readUpNext(page)).current).toBe(names[0]);

        await seekTo(page, 29.5);
        await expect
            .poll(() => readUpNext(page))
            .toEqual({
                current: names[3],
                queued: [],
                rest: names.slice(1),
            });
    });

    for (const [how, choose] of [
        ["a click", (item: Locator) => item.click()],
        ["Enter", (item: Locator) => item.press("Enter")],
        ["Space", (item: Locator) => item.press("Space")],
    ] as const) {
        test(`${how} on Download in the menu downloads the song`, async ({
            page,
        }) => {
            // Downloading is only in the menu, not next to each song.
            await expect(page.locator("main a[download]")).toHaveCount(0);
            await stubDownloads(page);
            await openMenu(page, 1);
            const item = page.getByRole("menuitem", { name: "Download" });
            const href = await item.getAttribute("href");
            const download = page.waitForEvent("download");
            await choose(item);
            expect((await download).url()).toBe(href);
            await expect(page.getByRole("menu")).toHaveCount(0);
        });
    }

    // Space and the arrow keys control the player everywhere else.
    test("the menu works with a keyboard without controlling the player", async ({
        page,
    }) => {
        const names = await titles(page);
        await startSong(page, 0);
        await seekTo(page, 10);
        await songs(page)
            .nth(2)
            .getByRole("button", { name: /^More options for / })
            .focus();
        await page.keyboard.press("Enter");
        await expect(
            page.getByRole("menuitem", { name: "Add to queue" }),
        ).toBeFocused();

        await page.keyboard.press("ArrowRight");
        expect(await currentTime(page)).toBeLessThan(15);
        await page.keyboard.press("Space");
        await expect(page.getByRole("menu")).toHaveCount(0);
        expect(await isPaused(page)).toBe(false);
        expect((await upNext(page)).queued).toEqual([names[2]]);
    });
});

test.describe("on a phone", () => {
    test.use({
        viewport: { width: 360, height: 740 },
        hasTouch: true,
        isMobile: true,
    });

    test.beforeEach(async ({ page }) => {
        await stubAudio(page);
        await page.goto("/era/views");
    });

    for (const view of ["grid", "list"] as const) {
        test(`the menu opens as a drawer from the ${view}`, async ({
            page,
        }) => {
            if (view === "list")
                await page.getByRole("button", { name: "Show as list" }).tap();
            const names = await titles(page);
            await startSong(page, 0);
            await openMenu(page, 2);
            const drawer = page.getByRole("dialog", {
                name: names[2],
                exact: true,
            });
            await expect(
                drawer.getByRole("link", { name: "Download" }),
            ).toBeVisible();
            await expect(page.getByRole("menu")).toHaveCount(0);

            await drawer.getByRole("button", { name: "Add to queue" }).tap();
            await expect(drawer).toHaveCount(0);
            await expect(
                page.getByRole("dialog", { name: "Added to queue" }),
            ).toBeVisible();
            await expectPlaying(page, 0);
        });
    }

    test("Download in the drawer downloads the song and closes the drawer", async ({
        page,
    }) => {
        await stubDownloads(page);
        await openMenu(page, 1);
        const link = page.getByRole("link", { name: "Download" });
        const href = await link.getAttribute("href");
        const download = page.waitForEvent("download");
        await link.tap();
        expect((await download).url()).toBe(href);
        await expect(link).toHaveCount(0);
    });

    test("the full-screen player opens up next, and closing it goes back", async ({
        page,
    }) => {
        const names = await titles(page);
        await startSong(page, 0);
        await addFromDrawer(page, 2);
        await page.getByRole("button", { name: /^Open player: / }).tap();
        const full = page.getByRole("dialog", { name: names[0], exact: true });
        await full.getByRole("button", { name: "Queue" }).tap();
        expect(await readUpNext(page)).toEqual({
            current: names[0],
            queued: [names[2]],
            rest: names.slice(1),
        });

        await upNextDialog(page)
            .getByRole("button", { name: "Close queue" })
            .tap();
        await expect(upNextDialog(page)).toHaveCount(0);
        await expect(full).toBeVisible();
        expect(await isPaused(page)).toBe(false);
    });

    test("the confirmation doesn't cover the player", async ({ page }) => {
        await startSong(page, 0);
        await addFromDrawer(page, 2);
        const toast = page.getByRole("dialog", { name: "Added to queue" });
        const bar = page
            .locator("footer")
            .filter({ has: page.getByRole("button", { name: /^Open player/ }) })
            .locator("> div");
        const barTop = (await bar.boundingBox())!.y;
        await expect
            .poll(async () => {
                const box = (await toast.boundingBox())!;
                return box.y + box.height;
            })
            .toBeLessThanOrEqual(barTop);
        await expect(toast).toBeInViewport({ ratio: 1 });
    });
});
