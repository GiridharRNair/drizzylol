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
    addToPlaylist,
    editPanel,
    emptyPlaylist,
    expectPlaylistPage,
    glideTo,
    nameNewPlaylist,
    newPlaylistDialog,
    openEditPanel,
    openPlaylist,
    openPlaylistSubmenu,
    playlistItem,
    playlistLink,
    savedPlaylists,
    savePlaylists,
    toast,
} from "./fixtures/playlists";
import {
    addToQueue,
    openMenu,
    player,
    songs,
    titles,
    upNext,
} from "./fixtures/queue";

const GYM = emptyPlaylist("Gym");

const NOT_SAVED = "Couldn't save your playlists";

async function newPlaylist(page: Page, name: string) {
    await page.getByRole("button", { name: "New playlist" }).click();
    await nameNewPlaylist(page, name);
}

function deleteDialog(page: Page) {
    const dialog = page.getByRole("alertdialog");
    return {
        dialog,
        cancel: dialog.getByRole("button", { name: "Cancel" }),
        confirm: dialog.getByRole("button", { name: "Delete" }),
    };
}

test.beforeEach(({ page }) => stubAudio(page));

test.describe("on a desktop", () => {
    test("a playlist made from the sidebar opens, and is still there after a reload", async ({
        page,
    }) => {
        await page.goto("/");
        await page.getByRole("button", { name: "New playlist" }).click();
        const { dialog, name, create } = newPlaylistDialog(page);
        await expect(dialog).toContainText("saved only in this browser");
        await expect(name).toBeFocused();
        await name.fill("   ");
        await expect(create).toBeDisabled();
        await name.fill("  Late night ");
        await name.press("Enter");

        for (const reload of [false, true]) {
            if (reload) await page.reload();
            await expectPlaylistPage(page, "Late night");
            await expect(page.getByText(/^No songs yet/)).toBeVisible();
            await expect(playlistLink(page, "Late night")).toHaveAttribute(
                "data-active",
            );
        }
    });

    for (const view of ["grid", "list"] as const) {
        test(`songs can be added from the ${view}, each only once`, async ({
            page,
        }) => {
            await savePlaylists(page, GYM, emptyPlaylist("Chill"));
            await page.goto("/era/views");
            if (view === "list")
                await page
                    .getByRole("button", { name: "Show as list" })
                    .click();
            const names = await titles(page);
            await addToPlaylist(page, "Gym", 3, 1);
            await expect(toast(page, "Added to Gym")).toBeVisible();

            await openPlaylistSubmenu(page, 3);
            await expect(playlistItem(page, "Gym")).toBeChecked();
            await expect(playlistItem(page, "Gym")).toBeDisabled();
            await expect(playlistItem(page, "Chill")).not.toBeChecked();
            await page.keyboard.press("Escape");
            await page.keyboard.press("Escape");

            await openPlaylist(page, "Gym");
            expect(await titles(page)).toEqual([names[3], names[1]]);
            await page.reload();
            await expect(songs(page)).toHaveCount(2);
            expect(await titles(page)).toEqual([names[3], names[1]]);
        });
    }

    test("a playlist made while adding a song starts with it", async ({
        page,
    }) => {
        await page.goto("/era/views");
        const names = await titles(page);
        await openPlaylistSubmenu(page, 2);
        const create = page.getByRole("menuitem", { name: "New playlist" });
        await glideTo(page, create);
        await create.click();
        await nameNewPlaylist(page, "Gym");

        await expect(toast(page, "Added to Gym")).toBeVisible();
        await expect(page).toHaveURL("/era/views");
        await openPlaylist(page, "Gym");
        expect(await titles(page)).toEqual([names[2]]);
    });

    test("a song can be added with the keyboard, and typing a name doesn't pause the music", async ({
        page,
    }) => {
        await savePlaylists(page, GYM);
        await page.goto("/era/views");
        await startSong(page, 0);
        await songs(page)
            .nth(1)
            .getByRole("button", { name: /^More options for / })
            .press("Enter");
        const submenu = page.getByRole("menuitem", { name: "Add to playlist" });
        await page.keyboard.press("ArrowDown");
        await expect(submenu).toBeFocused();
        await page.keyboard.press("ArrowRight");
        await expect(playlistItem(page, "Gym")).toBeFocused();
        await page.keyboard.press("Space");
        await expect(toast(page, "Added to Gym")).toBeVisible();

        await page.getByRole("button", { name: "New playlist" }).click();
        await expect(newPlaylistDialog(page).name).toBeFocused();
        await page.keyboard.type("Late night");
        await expect(newPlaylistDialog(page).name).toHaveValue("Late night");
        expect(await isPaused(page)).toBe(false);
    });

    test("a playlist plays like an era: in order, with the queue, repeat, previous and shuffle", async ({
        page,
    }) => {
        await savePlaylists(page, GYM);
        await page.goto("/era/views");
        const era = await titles(page);
        await addToPlaylist(page, "Gym", 4, 0, 2);
        await openPlaylist(page, "Gym");
        const names = [era[4], era[0], era[2]];
        const { next, previous, repeat, shuffle } = player(page);

        await page.getByRole("button", { name: "Play Gym" }).click();
        await expectPlaying(page, 0);
        expect((await upNext(page)).rest).toEqual(names.slice(1));

        // One song ending by itself, with another queued.
        await addToQueue(page, 2);
        await seekTo(page, 29.5);
        await expectPlaying(page, 2);
        await next.click();
        await expectPlaying(page, 1);
        await next.click();
        await expectPlaying(page, 2);
        await expect(next).toBeDisabled();

        await repeat.click();
        await next.click();
        await expectPlaying(page, 0);
        await previous.click();
        await expectPlaying(page, 2);

        await shuffle.click();
        const { current, rest } = await upNext(page);
        expect(current).toBe(names[2]);
        expect(rest.toSorted()).toEqual(names.toSorted());
    });

    test("the button in the player adds the song that was playing when it was clicked", async ({
        page,
    }) => {
        await savePlaylists(page, GYM);
        await page.goto("/era/views");
        const names = await titles(page);
        await startSong(page, 0);
        await page.getByRole("button", { name: "Add to playlist" }).click();
        await expect(playlistItem(page, "Gym")).toBeVisible();
        await seekTo(page, 29.5);
        await expect(player(page).title).toHaveText(names[1]);

        await playlistItem(page, "Gym").click();
        await expect(toast(page, "Added to Gym")).toBeVisible();
        await openPlaylist(page, "Gym");
        expect(await titles(page)).toEqual([names[0]]);
    });

    for (const shuffled of [false, true]) {
        test(`a song added to the playlist that is playing plays last${shuffled ? ", even with shuffle on" : ""}`, async ({
            page,
        }) => {
            await savePlaylists(page, GYM);
            await page.goto("/era/views");
            const names = await titles(page);
            await addToPlaylist(page, "Gym", 0, 1, 2);
            await openPlaylist(page, "Gym");
            const { next, shuffle, title } = player(page);
            await startSong(page, 0);
            if (shuffled) await shuffle.click();
            const { rest } = await upNext(page);

            await page.getByRole("link", { name: /^Views/ }).click();
            await expect(songs(page)).toHaveCount(names.length);
            await seekTo(page, 10);
            await addToPlaylist(page, "Gym", 5);
            expect(await currentTime(page)).toBeGreaterThanOrEqual(10);
            expect(await upNext(page)).toEqual({
                current: names[0],
                queued: [],
                rest: [...rest, names[5]],
            });
            for (const name of [...rest, names[5]]) {
                await next.click();
                await expect(title).toHaveText(name);
            }
            await expect(next).toBeDisabled();
        });
    }

    test("a playlist is deleted only after confirming, and the music carries on", async ({
        page,
    }) => {
        await savePlaylists(page, GYM, emptyPlaylist("Chill"));
        await page.goto("/era/views");
        const names = await titles(page);
        await addToPlaylist(page, "Gym", 0, 1);
        await openPlaylist(page, "Gym");
        const address = page.url();
        await startSong(page, 0);
        await seekTo(page, 10);

        const { dialog, cancel, confirm } = deleteDialog(page);
        await openEditPanel(page);
        await editPanel(page).remove.click();
        await cancel.click();
        await expect(dialog).toHaveCount(0);
        await expect(editPanel(page).removes).toHaveCount(2);

        await editPanel(page).remove.click();
        await confirm.click();
        await expect(page).toHaveURL("/");
        await expect(toast(page, "Deleted Gym")).toBeVisible();
        await expect(playlistLink(page, "Gym")).toHaveCount(0);
        await expect(playlistLink(page, "Chill")).toBeVisible();
        expect(await isPaused(page)).toBe(false);
        expect(await currentTime(page)).toBeGreaterThanOrEqual(10);
        await player(page).next.click();
        await expect(player(page).title).toHaveText(names[1]);

        await page.goto(address);
        await expectPlaylistPage(page, "Playlist not found");
        await expect(playlistLink(page, "Gym")).toHaveCount(0);
    });

    test("two tabs show and keep each other's changes", async ({
        page,
        context,
    }) => {
        await savePlaylists(page, GYM);
        await page.goto("/era/views");
        const other = await context.newPage();
        await other.goto("/era/views");
        const names = await titles(page);
        await expect(playlistLink(other, "Gym")).toBeVisible();

        await addToPlaylist(page, "Gym", 0);
        await newPlaylist(other, "Chill");
        await expect(playlistLink(page, "Chill")).toBeVisible();
        await openPlaylist(other, "Gym");
        expect(await titles(other)).toEqual([names[0]]);
        await addToPlaylist(page, "Gym", 1);
        await expect(songs(other)).toHaveCount(2);

        expect(
            (await savedPlaylists(page)).map(({ name, songIds }) => [
                name,
                songIds.length,
            ]),
        ).toEqual([
            ["Gym", 2],
            ["Chill", 0],
        ]);
    });

    test("songs that are no longer on the site are skipped, but stay saved", async ({
        page,
    }) => {
        await savePlaylists(page, { ...GYM, songIds: ["taken-down"] });
        await page.goto("/era/views");
        const names = await titles(page);
        await addToPlaylist(page, "Gym", 0, 1);
        await openPlaylist(page, "Gym");
        expect(await titles(page)).toEqual(names.slice(0, 2));
        await page.getByRole("button", { name: "Play Gym" }).click();
        await expectPlaying(page, 0);

        const [{ songIds }] = await savedPlaylists(page);
        expect(songIds).toHaveLength(3);
        expect(songIds[0]).toBe("taken-down");
    });

    for (const [problem, breakStorage] of [
        [
            "blocked",
            () =>
                Object.defineProperty(window, "localStorage", {
                    get() {
                        throw new DOMException("Blocked", "SecurityError");
                    },
                }),
        ],
        [
            "full",
            () => {
                Storage.prototype.setItem = () => {
                    throw new DOMException("Full", "QuotaExceededError");
                };
            },
        ],
    ] as const) {
        test(`playlists work until a reload if storage is ${problem}, and people are told`, async ({
            page,
        }) => {
            await page.addInitScript(breakStorage);
            await page.goto("/era/views");
            const names = await titles(page);
            await newPlaylist(page, "Gym");
            await expectPlaylistPage(page, "Gym");
            await expect(toast(page, NOT_SAVED)).toBeVisible();

            await page.getByRole("link", { name: /^Views/ }).click();
            await expect(songs(page)).toHaveCount(names.length);
            await addToPlaylist(page, "Gym", 0);
            await expect(toast(page, "Added to Gym")).toHaveCount(0);
            await openPlaylist(page, "Gym");
            expect(await titles(page)).toEqual([names[0]]);
            await startSong(page, 0);
        });
    }

    test("invalid saved data doesn't break the site", async ({ page }) => {
        await page.addInitScript(() => {
            if (!localStorage.getItem("playlists")?.startsWith("{"))
                localStorage.setItem("playlists", "nonsense");
        });
        await page.goto("/");
        await newPlaylist(page, "Gym");
        await expectPlaylistPage(page, "Gym");
        await page.reload();
        await expectPlaylistPage(page, "Gym");
    });
});

test.describe("on a phone", () => {
    test.use({
        viewport: { width: 360, height: 740 },
        hasTouch: true,
        isMobile: true,
    });

    function drawer(page: Page) {
        const dialog = page.getByRole("dialog", { name: "Add to playlist" });
        return {
            dialog,
            item: (name: string) =>
                dialog.getByRole("button", { name, exact: true }),
        };
    }

    // Outside the song menu, this is the one in the floating player.
    function addButton(page: Page) {
        return page.getByRole("button", { name: "Add to playlist" });
    }

    test("the song menu opens a second drawer, and picking a playlist closes both", async ({
        page,
    }) => {
        await savePlaylists(page, GYM);
        await page.goto("/era/views");
        const { dialog, item } = drawer(page);
        await openMenu(page, 1);
        await addButton(page).tap();
        await item("Gym").tap();
        await expect(page.locator('[data-slot="drawer-popup"]')).toHaveCount(0);
        await expect(toast(page, "Added to Gym")).toBeVisible();

        await openMenu(page, 1);
        await addButton(page).tap();
        await expect(dialog).toBeVisible();
        await expect(item("Gym")).toBeDisabled();
        await expect(item("Gym")).toHaveAttribute("aria-pressed", "true");
        const [{ songIds }] = await savedPlaylists(page);
        expect(songIds).toHaveLength(1);
    });

    test("the button in the floating player adds the song that was playing when it was tapped", async ({
        page,
    }) => {
        await savePlaylists(page, GYM);
        await page.goto("/era/views");
        const names = await titles(page);
        await startSong(page, 0);
        await addButton(page).tap();

        const { dialog, item } = drawer(page);
        await expect(dialog).toBeVisible();
        // Only this drawer, not the full-screen player, and the page behind it is dimmed.
        await expect(page.getByRole("dialog")).toHaveCount(1);
        await expect(
            page.locator('[data-slot="drawer-overlay"]'),
        ).toBeVisible();
        await seekTo(page, 29.5);
        await expect(
            page.locator("footer").getByText(names[1]).first(),
        ).toBeAttached();
        await expect(dialog).toContainText(names[0]);

        await item("Gym").tap();
        await expect(dialog).toHaveCount(0);
        await expect(toast(page, "Added to Gym")).toBeVisible();
        await page.goto("/playlists?id=gym");
        await expect(songs(page)).toHaveCount(1);
        expect(await titles(page)).toEqual([names[0]]);
    });

    test("the full-screen player has no button to add to a playlist", async ({
        page,
    }) => {
        await page.goto("/era/views");
        await startSong(page, 0);
        await page.getByRole("button", { name: /^Open player: / }).tap();
        const full = page.getByRole("dialog");
        await expect(
            full.getByRole("button", { name: "Close player" }),
        ).toBeVisible();
        await expect(addButton(page)).toHaveCount(0);
    });

    test("playlists can be made from the drawer and the sidebar", async ({
        page,
    }) => {
        await page.goto("/era/views");
        const names = await titles(page);
        await openMenu(page, 0);
        await addButton(page).tap();
        await drawer(page).item("New playlist").tap();
        await expect(page.locator('[data-slot="drawer-popup"]')).toHaveCount(0);
        await nameNewPlaylist(page, "Gym");
        await expect(toast(page, "Added to Gym")).toBeVisible();

        const openSidebar = page.getByRole("button", {
            name: "Toggle Sidebar",
        });
        await openSidebar.tap();
        await page.getByRole("button", { name: "New playlist" }).tap();
        await nameNewPlaylist(page, "Chill");
        await expectPlaylistPage(page, "Chill");
        await openSidebar.tap();
        await openPlaylist(page, "Gym");
        expect(await titles(page)).toEqual([names[0]]);
    });
});
