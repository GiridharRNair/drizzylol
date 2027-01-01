import { expect, test, type Page } from "@playwright/test";
import { stubAudio } from "./fixtures/audio";
import {
    currentTime,
    expectPlaying,
    isPaused,
    seekTo,
    startSong,
} from "./fixtures/player";
import {
    closeEditPanel,
    editPanel,
    emptyPlaylist,
    expectPlaylistPage,
    openEditPanel,
    playlistLink,
    savedPlaylists,
    savePlaylists,
    toast,
} from "./fixtures/playlists";
import { addToQueue, openMenu, player, titles, upNext } from "./fixtures/queue";
import { centerOf, dragOver } from "./fixtures/reorder";
import { drag } from "./fixtures/touch";

const NOT_SAVED = "Couldn't save your playlists";
const REMOVE = "Remove from this playlist";

// Opens a playlist with the first songs of the catalog, and returns their titles.
async function openGym(page: Page, count = 5) {
    const songIds = (await catalogIds(page)).slice(0, count);
    await savePlaylists(page, { ...emptyPlaylist("Gym"), songIds });
    await page.goto("/playlists?id=gym");
    await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(
        count,
    );
    return titles(page);
}

// Songs have no ID on the page, but their audio files are named after it.
async function catalogIds(page: Page): Promise<string[]> {
    const response = await page.request.get(
        "https://media.drizzy.lol/tracks.json",
    );
    const { tracks } = (await response.json()) as { tracks: { id: string }[] };
    return tracks.map(({ id }) => id);
}

// Loading a song again would start it over, so its time tells if it was interrupted.
async function expectUninterrupted(page: Page, title: string) {
    expect(await currentTime(page)).toBeGreaterThanOrEqual(5);
    expect(await isPaused(page)).toBe(false);
    await expect(player(page).title).toHaveText(title);
}

async function expectTitles(page: Page, names: string[]) {
    await expect.poll(() => titles(page)).toEqual(names);
}

// Right now, without waiting, because messages go away by themselves.
function toastCount(page: Page) {
    return page.locator('[data-slot="toast"]').count();
}

function fillStorage(page: Page) {
    return page.evaluate(() => {
        Storage.prototype.setItem = () => {
            throw new DOMException("Full", "QuotaExceededError");
        };
    });
}

test.beforeEach(({ page }) => stubAudio(page));

test.describe("on a desktop", () => {
    test("a new name shows everywhere, and is still there after a reload", async ({
        page,
    }) => {
        await openGym(page);
        await startSong(page, 0);
        await openEditPanel(page);
        const { name, panel } = editPanel(page);
        await name.fill("  Leg day ");
        await name.press("Enter");
        await expect(name).toHaveValue("Leg day");
        // The page behind the panel is hidden from screen readers.
        await expect(
            page.getByRole("link", { name: "Leg day", includeHidden: true }),
        ).toBeVisible();

        // An empty name goes back to the old one, and closing the panel saves too.
        await name.fill("  ");
        await name.press("Enter");
        await expect(name).toHaveValue("Leg day");
        await name.focus();
        await page.keyboard.press("End");
        await page.keyboard.type(" 2 ");
        expect(await isPaused(page)).toBe(false);
        await page.keyboard.press("Escape");
        await expect(panel).toHaveCount(0);

        await expectPlaylistPage(page, "Leg day 2");
        await player(page).queue.click();
        await expect(
            page.getByRole("list", { name: "Next from Leg day 2" }),
        ).toBeVisible();
        await page.reload();
        await expectPlaylistPage(page, "Leg day 2");
        await expect(playlistLink(page, "Leg day 2")).toBeVisible();
    });

    test("songs can be moved with a mouse and a keyboard, and stay there", async ({
        page,
    }) => {
        const [a, b, c, d, e] = await openGym(page);
        await openEditPanel(page);
        const { handles, status } = editPanel(page);
        await dragOver(page, handles.nth(0), handles.nth(2));
        await page.mouse.up();
        await expect(status).toHaveText(`${a} moved to position 3 of 5`);
        await handles.nth(4).press("ArrowUp");
        await expect(handles.nth(3)).toBeFocused();
        expect(await editPanel(page).titles()).toEqual([b, c, a, e, d]);

        await closeEditPanel(page);
        await expectTitles(page, [b, c, a, e, d]);
        await page.reload();
        await expectTitles(page, [b, c, a, e, d]);
    });

    test("songs can be removed until none are left", async ({ page }) => {
        const [a, , c] = await openGym(page, 3);
        await openEditPanel(page);
        const { panel, removes, close } = editPanel(page);
        await removes.nth(1).press("Enter");
        expect(await editPanel(page).titles()).toEqual([a, c]);
        await expect(removes.nth(1)).toBeFocused();
        await page.keyboard.press("Enter");
        await expect(removes).toHaveCount(1);
        await page.keyboard.press("Enter");
        await expect(panel).toContainText("This playlist has no songs.");
        await expect(close).toBeFocused();
        expect((await savedPlaylists(page))[0].songIds).toEqual([]);

        await closeEditPanel(page);
        await expect(page.getByText(/^No songs yet/)).toBeVisible();
    });

    test("songs that are no longer on the site keep their place", async ({
        page,
    }) => {
        const songIds = (await catalogIds(page)).slice(0, 2);
        await savePlaylists(page, {
            ...emptyPlaylist("Gym"),
            songIds: ["taken-down", ...songIds],
        });
        await page.goto("/playlists?id=gym");
        await openEditPanel(page);
        await expect(editPanel(page).handles).toHaveCount(2);
        await editPanel(page).handles.first().press("ArrowDown");
        await expect
            .poll(async () => (await savedPlaylists(page))[0].songIds)
            .toEqual(["taken-down", songIds[1], songIds[0]]);
    });

    test("the playlist that is playing follows its new order, without removed songs", async ({
        page,
    }) => {
        const [a, b, , d, e] = await openGym(page);
        await startSong(page, 1);
        await seekTo(page, 5);
        await openEditPanel(page);
        const { handles, removes } = editPanel(page);
        await removes.nth(2).click();
        await handles.nth(3).press("ArrowUp");
        await closeEditPanel(page);

        await expectTitles(page, [a, b, e, d]);
        await expectUninterrupted(page, b);
        expect((await upNext(page)).rest).toEqual([e, d]);
        for (const index of [2, 3]) {
            await player(page).next.click();
            await expectPlaying(page, index);
        }
        await expect(player(page).next).toBeDisabled();
    });

    test("with shuffle on, removed songs are skipped but a new order isn't followed", async ({
        page,
    }) => {
        const names = await openGym(page);
        const { shuffle } = player(page);
        await startSong(page, 0);
        await shuffle.click();
        await seekTo(page, 5);
        const { rest } = await upNext(page);
        await openEditPanel(page);
        await editPanel(page).handles.nth(4).press("ArrowUp");
        await editPanel(page).removes.nth(1).click();
        await closeEditPanel(page);
        await expectUninterrupted(page, names[0]);
        expect((await upNext(page)).rest).toEqual(
            rest.filter((name) => name !== names[1]),
        );

        await shuffle.click();
        expect((await upNext(page)).rest).toEqual([
            names[2],
            names[4],
            names[3],
        ]);
    });

    test("removing the song that is playing lets it finish, and then it is gone", async ({
        page,
    }) => {
        const [a, b, c, d] = await openGym(page, 4);
        const { next, previous, repeat, shuffle, title } = player(page);
        await startSong(page, 1);
        await seekTo(page, 5);
        await openEditPanel(page);
        await editPanel(page).removes.nth(1).click();
        await closeEditPanel(page);
        await expectTitles(page, [a, c, d]);
        await expectUninterrupted(page, b);
        expect((await upNext(page)).rest).toEqual([c, d]);

        // The player stays, and with repeat this song doesn't come around again.
        await shuffle.click();
        await shuffle.click();
        await expectUninterrupted(page, b);
        await repeat.click();
        expect((await upNext(page)).rest).toEqual([a, c, d]);

        await seekTo(page, 29.5);
        await expect(title).toHaveText(a);
        for (const name of [c, d, a]) {
            await next.click();
            await expect(title).toHaveText(name);
        }
        await previous.click();
        await expect(title).toHaveText(d);
    });

    test("a removed song still plays if it is in the queue", async ({
        page,
    }) => {
        const [a, b, c] = await openGym(page, 3);
        await startSong(page, 0);
        await addToQueue(page, 1);
        await openEditPanel(page);
        await editPanel(page).removes.nth(1).click();
        await closeEditPanel(page);
        expect(await upNext(page)).toEqual({
            current: a,
            queued: [b],
            rest: [c],
        });
    });

    test("a song can be removed from its menu, without a message", async ({
        page,
    }) => {
        const [a, , c, d, e] = await openGym(page);
        await startSong(page, 0);
        await openMenu(page, 1);
        await page.getByRole("menuitem", { name: REMOVE }).click();
        await expectTitles(page, [a, c, d, e]);
        expect(await toastCount(page)).toBe(0);
        await expect(
            page
                .getByRole("main")
                .getByRole("listitem")
                .nth(1)
                .getByRole("button", { name: /^More options for / }),
        ).toBeFocused();
        expect((await upNext(page)).rest).toEqual([c, d, e]);

        await page.reload();
        await expectTitles(page, [a, c, d, e]);
    });

    test("songs can't be removed from an era", async ({ page }) => {
        await page.goto("/era/views");
        await openMenu(page, 0);
        await expect(
            page.getByRole("menuitem", { name: "Add to queue" }),
        ).toBeVisible();
        await expect(page.getByRole("menuitem", { name: REMOVE })).toHaveCount(
            0,
        );
    });

    test("people are told in the panel, and after closing it, when changes aren't saved", async ({
        page,
    }) => {
        const [a, b, c] = await openGym(page, 3);
        await fillStorage(page);
        await openEditPanel(page);
        const { panel, handles } = editPanel(page);
        await expect(panel.getByRole("alert")).toHaveCount(0);
        await handles.first().press("ArrowDown");
        await expect(panel.getByRole("alert")).toContainText(NOT_SAVED);
        await closeEditPanel(page);
        await expect(toast(page, NOT_SAVED)).toBeVisible();
        await expectTitles(page, [b, a, c]);
    });

    test("people are still told when removing a song from its menu isn't saved", async ({
        page,
    }) => {
        const [a, , c] = await openGym(page, 3);
        await fillStorage(page);
        await openMenu(page, 1);
        await page.getByRole("menuitem", { name: REMOVE }).click();
        await expect(toast(page, NOT_SAVED)).toBeVisible();
        await expectTitles(page, [a, c]);
    });
});

test.describe("on a phone", () => {
    test.use({
        viewport: { width: 360, height: 740 },
        hasTouch: true,
        isMobile: true,
    });

    test("the panel covers the screen, and songs can be dragged, removed and renamed by touch", async ({
        page,
    }) => {
        const [a, b, c] = await openGym(page, 3);
        await openEditPanel(page);
        const { panel, name, handles, removes, close } = editPanel(page);
        expect(await panel.boundingBox()).toEqual({
            x: 0,
            y: 0,
            width: 360,
            height: 740,
        });
        // Otherwise the keyboard would open along with the panel.
        await expect(name).not.toBeFocused();

        await drag(
            page,
            await centerOf(handles.nth(0)),
            await centerOf(handles.nth(2)),
        );
        await expect.poll(() => editPanel(page).titles()).toEqual([b, c, a]);
        await removes.nth(1).tap();
        await expect.poll(() => editPanel(page).titles()).toEqual([b, a]);

        // Closing it saves the name, even with the field still focused.
        await name.tap();
        await name.fill("Leg day");
        await close.tap();
        await expect(panel).toHaveCount(0);
        await expectPlaylistPage(page, "Leg day");
        await expectTitles(page, [b, a]);
    });

    test("a song can be removed from its drawer, without a message", async ({
        page,
    }) => {
        const [a, , c] = await openGym(page, 3);
        await openMenu(page, 1);
        await page.getByRole("button", { name: REMOVE }).tap();
        await expect(page.locator('[data-slot="drawer-popup"]')).toHaveCount(0);
        await expectTitles(page, [a, c]);
        expect(await toastCount(page)).toBe(0);
    });
});
