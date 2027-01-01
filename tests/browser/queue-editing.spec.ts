import { expect, test, type Locator, type Page } from "@playwright/test";
import { stubAudio } from "./fixtures/audio";
import {
    currentTime,
    expectPlaying,
    isPaused,
    seekTo,
    startSong,
} from "./fixtures/player";
import {
    addFromDrawer,
    addToQueue,
    player,
    readUpNext,
    titles,
    upNextDialog,
} from "./fixtures/queue";
import { drag } from "./fixtures/touch";

function queue(page: Page) {
    const dialog = upNextDialog(page);
    const list = dialog.getByRole("list", { name: "Queue" });
    return {
        dialog,
        list,
        rows: list.getByRole("listitem"),
        handles: list.getByRole("button", { name: /^Move / }),
        removes: list.getByRole("button", { name: /^Remove / }),
        clear: dialog.getByRole("button", { name: "Clear queue" }),
        close: dialog.getByRole("button", { name: "Close queue" }),
        status: dialog.getByRole("status").first(),
    };
}

// The drawer slides in, so wait until it has stopped moving.
async function openQueue(page: Page) {
    await player(page).queue.click();
    await settled(page);
}

async function settled(page: Page) {
    await expect(queue(page).dialog).toBeInViewport({ ratio: 1 });
}

async function expectQueued(page: Page, names: string[]) {
    await expect
        .poll(async () => (await readUpNext(page)).queued)
        .toEqual(names);
}

// The songs that play after the queue.
function next(page: Page) {
    const list = upNextDialog(page).getByRole("list", { name: /^Next from / });
    return {
        rows: list.getByRole("listitem"),
        handles: list.getByRole("button", { name: /^Move / }),
        status: upNextDialog(page).getByRole("status").last(),
    };
}

async function expectRest(page: Page, names: string[]) {
    await expect.poll(async () => (await readUpNext(page)).rest).toEqual(names);
}

async function closeQueue(page: Page) {
    await page.keyboard.press("Escape");
    await expect(queue(page).dialog).toHaveCount(0);
}

async function centerOf(
    page: Page,
    index: number,
    handles: Locator = queue(page).handles,
) {
    const box = await handles.nth(index).boundingBox();
    if (!box) throw new Error("Not on screen");
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

// Takes hold of a row and moves it over another one, without letting go.
async function dragOver(
    page: Page,
    from: number,
    to: number,
    handles?: Locator,
) {
    const start = await centerOf(page, from, handles);
    const end = await centerOf(page, to, handles);
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(end.x, end.y, { steps: 5 });
}

test.describe("on a desktop", () => {
    // The names of the era's songs. Song 0 is playing and 2, 3 and 4 are queued.
    let names: string[];

    test.beforeEach(async ({ page }) => {
        await stubAudio(page);
        await page.goto("/era/views");
        names = await titles(page);
        await startSong(page, 0);
        await addToQueue(page, 2, 3, 4);
        await seekTo(page, 5);
    });

    // Loading a song again would start it over, so its time tells if it was interrupted.
    async function expectUninterrupted(page: Page) {
        expect(await currentTime(page)).toBeGreaterThanOrEqual(5);
        expect(await isPaused(page)).toBe(false);
        expect((await readUpNext(page)).current).toBe(names[0]);
    }

    test("songs can be dragged down and up, and play in their new order", async ({
        page,
    }) => {
        await openQueue(page);
        await dragOver(page, 0, 2);
        await page.mouse.up();
        await expectQueued(page, [names[3], names[4], names[2]]);
        await expect(queue(page).status).toHaveText(
            `${names[2]} moved to position 3 of 3`,
        );

        await dragOver(page, 1, 0);
        await page.mouse.up();
        await expectQueued(page, [names[4], names[3], names[2]]);
        await expectUninterrupted(page);

        await page.keyboard.press("Escape");
        await expect(queue(page).dialog).toHaveCount(0);
        for (const index of [4, 3, 2, 1]) {
            await player(page).next.click();
            await expectPlaying(page, index);
        }
    });

    test("other songs make room for the dragged one, and Escape puts it back", async ({
        page,
    }) => {
        await openQueue(page);
        const { dialog, rows } = queue(page);
        const top = async (index: number) =>
            Math.round((await rows.nth(index).boundingBox())!.y);
        const tops = [await top(0), await top(1), await top(2)];

        await dragOver(page, 0, 2);
        await expect
            .poll(async () => [await top(0), await top(1), await top(2)])
            .toEqual([tops[2], tops[0], tops[1]]);

        await page.keyboard.press("Escape");
        await expect
            .poll(async () => [await top(0), await top(1), await top(2)])
            .toEqual(tops);
        await page.mouse.up();
        await expect(dialog).toBeVisible();
        await expectQueued(page, [names[2], names[3], names[4]]);
    });

    test("the arrow keys move a song without controlling the player", async ({
        page,
    }) => {
        await openQueue(page);
        const { handles, status } = queue(page);
        await handles.first().focus();

        // Already first, so there is nowhere to go.
        await page.keyboard.press("ArrowUp");
        await expectQueued(page, [names[2], names[3], names[4]]);

        await page.keyboard.press("ArrowDown");
        await expectQueued(page, [names[3], names[2], names[4]]);
        await expect(handles.nth(1)).toBeFocused();
        await expect(status).toHaveText(`${names[2]} moved to position 2 of 3`);

        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("ArrowDown");
        await expectQueued(page, [names[3], names[4], names[2]]);
        await expect(handles.nth(2)).toBeFocused();

        await page.keyboard.press("ArrowUp");
        await expectQueued(page, [names[3], names[2], names[4]]);
        await expect(handles.nth(1)).toBeFocused();
        await expectUninterrupted(page);
    });

    test("songs can be removed one by one, keeping the keyboard's place", async ({
        page,
    }) => {
        await openQueue(page);
        const { removes, close, list } = queue(page);
        await removes.nth(1).focus();
        await page.keyboard.press("Enter");
        await expectQueued(page, [names[2], names[4]]);
        await expect(removes.nth(1)).toBeFocused();

        await page.keyboard.press("Enter");
        await expectQueued(page, [names[2]]);
        await expect(removes.first()).toBeFocused();

        await page.keyboard.press("Enter");
        await expect(list).toHaveCount(0);
        await expect(close).toBeFocused();
        await expectUninterrupted(page);
        expect((await readUpNext(page)).rest).toEqual(names.slice(1));
    });

    test("only the chosen one of the same song moves or is removed", async ({
        page,
    }) => {
        await addToQueue(page, 2);
        await openQueue(page);
        const { handles, removes } = queue(page);
        await handles.nth(3).press("ArrowUp");
        await expectQueued(page, [names[2], names[3], names[2], names[4]]);
        await removes.first().click();
        await expectQueued(page, [names[3], names[2], names[4]]);
    });

    test("the queue can be cleared at once", async ({ page }) => {
        await openQueue(page);
        const { clear, close, list } = queue(page);
        await clear.click();
        await expect(list).toHaveCount(0);
        await expect(clear).toHaveCount(0);
        await expect(close).toBeFocused();
        await expectUninterrupted(page);
        expect((await readUpNext(page)).rest).toEqual(names.slice(1));

        await page.keyboard.press("Escape");
        await expect(queue(page).dialog).toHaveCount(0);
        await player(page).next.click();
        await expectPlaying(page, 1);
    });

    test("clearing the queue on the last song leaves nothing to play", async ({
        page,
    }) => {
        await startSong(page, -1);
        await openQueue(page);
        await queue(page).clear.click();
        await expect(queue(page).dialog).toContainText(
            "Nothing plays after this song.",
        );
        await page.keyboard.press("Escape");
        await expect(player(page).next).toBeDisabled();
    });

    test("a drag carries on when the first queued song starts playing", async ({
        page,
    }) => {
        await openQueue(page);
        await dragOver(page, 2, 1);
        await seekTo(page, 29.5);
        await expectQueued(page, [names[3], names[4]]);

        const { x, y } = await centerOf(page, 0);
        await page.mouse.move(x, y - 30, { steps: 5 });
        await page.mouse.up();
        await expectQueued(page, [names[4], names[3]]);
        expect((await readUpNext(page)).current).toBe(names[2]);
    });

    test("a drag ends when the dragged song starts playing", async ({
        page,
    }) => {
        await openQueue(page);
        await dragOver(page, 0, 2);
        await seekTo(page, 29.5);
        await expectQueued(page, [names[3], names[4]]);
        await page.mouse.up();
        expect((await readUpNext(page)).current).toBe(names[2]);

        // And the next drag works as usual.
        await dragOver(page, 0, 1);
        await page.mouse.up();
        await expectQueued(page, [names[4], names[3]]);
    });

    test("dragging to an edge scrolls to the rest of the queue", async ({
        page,
    }) => {
        await addToQueue(page, 5, 6, 7);
        await page.setViewportSize({ width: 1280, height: 340 });
        await openQueue(page);
        const { rows } = queue(page);
        await expect(rows.last()).not.toBeInViewport();

        // Only holding a handle near the edge doesn't scroll or move anything.
        const start = await centerOf(page, 2);
        expect(start.y).toBeGreaterThan(340 - 48);
        const before = await rows.first().boundingBox();
        await page.mouse.move(start.x, start.y);
        await page.mouse.down();
        await page.waitForTimeout(300);
        expect(await rows.first().boundingBox()).toEqual(before);
        await page.mouse.up();
        const added = [2, 3, 4, 5, 6, 7].map((index) => names[index]);
        await expectQueued(page, added);

        await dragOver(page, 0, 0);
        await page.mouse.move(start.x, 335, { steps: 5 });
        await expect(rows.last()).toBeInViewport({ ratio: 1 });
        await page.mouse.up();
        await expectQueued(page, [...added.slice(1), names[2]]);
    });
});

test.describe("the songs after the queue", () => {
    let names: string[];

    test.beforeEach(async ({ page }) => {
        // Tall enough that the songs these tests drag are on screen.
        await page.setViewportSize({ width: 1280, height: 900 });
        await stubAudio(page);
        await page.goto("/era/views");
        names = await titles(page);
    });

    test("can be moved, which next and previous follow", async ({ page }) => {
        const { next: skip, previous } = player(page);
        await startSong(page, 1);
        await seekTo(page, 5);
        await openQueue(page);
        const { handles, status } = next(page);

        await dragOver(page, 0, 2, handles);
        await page.mouse.up();
        const [, , second, third, fourth, ...others] = names;
        await expectRest(page, [third, fourth, second, ...others]);
        await expect(status).toHaveText(
            `${second} moved to position 3 of ${names.length - 2}`,
        );

        await handles.nth(1).press("ArrowUp");
        await expectRest(page, [fourth, third, second, ...others]);
        await expect(handles.first()).toBeFocused();
        expect(await currentTime(page)).toBeGreaterThanOrEqual(5);
        expect((await readUpNext(page)).current).toBe(names[1]);

        await closeQueue(page);
        for (const index of [4, 3, 2, 5]) {
            await skip.click();
            await expectPlaying(page, index);
        }
        for (const index of [2, 3, 4, 1, 0]) {
            await previous.click();
            await expectPlaying(page, index);
        }
    });

    test("can be moved while a queued song plays", async ({ page }) => {
        await startSong(page, 0);
        await addToQueue(page, 5, 4);
        await player(page).next.click();
        await expectPlaying(page, 5);
        await openQueue(page);
        await next(page).handles.first().press("ArrowDown");
        await expectRest(page, [names[2], names[1], ...names.slice(3)]);
        await expectQueued(page, [names[4]]);

        await closeQueue(page);
        for (const index of [4, 2, 1, 3]) {
            await player(page).next.click();
            await expectPlaying(page, index);
        }
    });

    test("can be moved when shuffled, until shuffle is turned off", async ({
        page,
    }) => {
        await startSong(page, 2);
        await player(page).shuffle.click();
        await openQueue(page);
        const [first, second, ...others] = (await readUpNext(page)).rest;
        await next(page).handles.first().press("ArrowDown");
        await expectRest(page, [second, first, ...others]);

        await closeQueue(page);
        await player(page).next.click();
        await expect(player(page).title).toHaveText(second);
        await startSong(page, 2);
        await player(page).shuffle.click();
        await openQueue(page);
        await expectRest(page, names.slice(3));
    });

    test("go around in their new order with repeat, ending with the current song", async ({
        page,
    }) => {
        const { next: skip, repeat } = player(page);
        const last = names.length - 1;
        await startSong(page, last - 2);
        await repeat.click();
        await openQueue(page);
        const { rows, handles } = next(page);
        await expect(rows).toHaveCount(names.length);
        await expect(handles).toHaveCount(names.length - 1);
        await expect(rows.last().getByRole("button")).toHaveCount(0);

        // From the next round to before the last two songs of this one.
        await dragOver(page, 2, 0, handles);
        await page.mouse.up();
        const round = [0, last - 1, last];
        for (let i = 1; i <= last - 2; i++) round.push(i);
        await expectRest(
            page,
            round.map((index) => names[index]),
        );

        // No song can go below the current one.
        await handles.last().press("ArrowDown");
        await expectRest(
            page,
            round.map((index) => names[index]),
        );

        await closeQueue(page);
        for (const index of [...round, ...round.slice(0, 2)]) {
            await skip.click();
            await expectPlaying(page, index);
        }
    });

    test("that haven't played yet still do after turning repeat off", async ({
        page,
    }) => {
        const { repeat } = player(page);
        const last = names.length - 1;
        await startSong(page, last - 2);
        await repeat.click();
        await openQueue(page);
        // The song that is up next goes below the first one of the next round.
        await dragOver(page, 0, 2, next(page).handles);
        await page.mouse.up();
        await expect
            .poll(async () => (await readUpNext(page)).rest.slice(0, 3))
            .toEqual([names[last], names[0], names[last - 1]]);

        await closeQueue(page);
        await repeat.click();
        await repeat.click();
        await openQueue(page);
        await expectRest(page, [names[last], names[0], names[last - 1]]);
    });
});

test.describe("on a phone", () => {
    test.use({
        viewport: { width: 360, height: 740 },
        hasTouch: true,
        isMobile: true,
    });

    test("songs can be moved, removed and cleared by touch", async ({
        page,
    }) => {
        await stubAudio(page);
        await page.goto("/era/views");
        const names = await titles(page);
        await startSong(page, 0);
        for (const index of [2, 3, 4]) await addFromDrawer(page, index);
        await page.getByRole("button", { name: /^Open player: / }).tap();
        const full = page.getByRole("dialog", { name: names[0], exact: true });
        await full.getByRole("button", { name: "Queue" }).tap();
        await settled(page);

        // Down is also the direction that swipes the drawer away.
        await drag(page, await centerOf(page, 0), await centerOf(page, 2));
        await expectQueued(page, [names[3], names[4], names[2]]);
        await drag(page, await centerOf(page, 2), await centerOf(page, 0));
        await expectQueued(page, [names[2], names[3], names[4]]);

        const { removes, clear, list, dialog } = queue(page);
        await removes.nth(1).tap();
        await expectQueued(page, [names[2], names[4]]);
        await clear.tap();
        await expect(list).toHaveCount(0);
        await expect(dialog).toBeVisible();

        const { handles } = next(page);
        await drag(
            page,
            await centerOf(page, 0, handles),
            await centerOf(page, 1, handles),
        );
        await expectRest(page, [names[2], names[1], ...names.slice(3)]);
        await expect(dialog).toBeVisible();
        expect((await readUpNext(page)).current).toBe(names[0]);
        expect(await isPaused(page)).toBe(false);
    });
});
