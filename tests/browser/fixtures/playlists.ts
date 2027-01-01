import { expect, type Locator, type Page } from "@playwright/test";
import { openMenu } from "./queue";

type SavedPlaylist = { id: string; name: string; songIds: string[] };

// What is in storage before the site is first opened. Reloading keeps later changes.
export function savePlaylists(page: Page, ...playlists: SavedPlaylist[]) {
    return page.addInitScript((playlists) => {
        if (localStorage.getItem("playlists") === null)
            localStorage.setItem(
                "playlists",
                JSON.stringify({ version: 1, playlists }),
            );
    }, playlists);
}

export function savedPlaylists(page: Page): Promise<SavedPlaylist[]> {
    return page.evaluate(
        () => JSON.parse(localStorage.getItem("playlists")!).playlists,
    );
}

export function emptyPlaylist(name: string): SavedPlaylist {
    return { id: name.toLowerCase(), name, songIds: [] };
}

export function playlistLink(page: Page, name: string) {
    return page.getByRole("link", { name, exact: true });
}

export async function openPlaylist(page: Page, name: string) {
    await playlistLink(page, name).click();
    await expectPlaylistPage(page, name);
}

export async function expectPlaylistPage(page: Page, name: string) {
    await expect(
        page.getByRole("heading", { name, exact: true, level: 1 }),
    ).toBeVisible();
}

export function newPlaylistDialog(page: Page) {
    const dialog = page.getByRole("dialog", { name: "New playlist" });
    return {
        dialog,
        name: dialog.getByRole("textbox", { name: "Playlist", exact: true }),
        create: dialog.getByRole("button", { name: "Create" }),
    };
}

export async function nameNewPlaylist(page: Page, name: string) {
    const { dialog, name: field, create } = newPlaylistDialog(page);
    await field.fill(name);
    await create.click();
    await expect(dialog).toHaveCount(0);
}

export function toast(page: Page, title: string) {
    return page.getByRole("dialog", { name: title, exact: true }).first();
}

export function playlistItem(page: Page, name: string) {
    return page.getByRole("menuitemcheckbox", { name, exact: true });
}

// Moves the mouse there as a person would. Jumping to it while the submenu is still opening
// can miss, and leaving the menu closes the submenu.
export async function glideTo(page: Page, item: Locator) {
    await item.evaluate((element) =>
        Promise.all(
            element
                .closest('[role="menu"]')!
                .getAnimations()
                .map((animation) => animation.finished),
        ),
    );
    const box = await item.boundingBox();
    if (!box) throw new Error("Not on screen");
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, {
        steps: 10,
    });
}

export async function openPlaylistSubmenu(page: Page, index: number) {
    await openMenu(page, index);
    const trigger = page.getByRole("menuitem", { name: "Add to playlist" });
    // Right after changing pages, the page can still move while the menu opens. That leaves
    // the mouse beside the item, so aim again as a person would.
    await expect(async () => {
        await glideTo(page, trigger);
        await trigger.click();
        await expect(
            page.getByRole("menuitem", { name: "New playlist" }),
        ).toBeVisible({ timeout: 1_000 });
    }).toPass();
}

export async function addToPlaylist(
    page: Page,
    name: string,
    ...indexes: number[]
) {
    for (const index of indexes) {
        await openPlaylistSubmenu(page, index);
        await glideTo(page, playlistItem(page, name));
        await playlistItem(page, name).click();
        await expect(page.getByRole("menu")).toHaveCount(0);
    }
}

export function editPanel(page: Page) {
    const panel = page.getByRole("dialog", { name: "Edit playlist" });
    const list = panel.getByRole("list", { name: "Songs" });
    return {
        panel,
        list,
        name: panel.getByRole("textbox", { name: "Playlist", exact: true }),
        titles: () =>
            list
                .getByRole("listitem")
                .locator("p:first-child")
                .allTextContents(),
        handles: list.getByRole("button", { name: /^Move / }),
        removes: list.getByRole("button", { name: /^Remove / }),
        status: panel.getByRole("status"),
        remove: panel.getByRole("button", { name: "Delete playlist" }),
        close: panel.getByRole("button", { name: "Close" }),
    };
}

// The panel slides in, so wait until it has stopped moving.
export async function openEditPanel(page: Page) {
    await page.getByRole("button", { name: /^Edit / }).click();
    await expect(editPanel(page).panel).toBeInViewport({ ratio: 1 });
}

export async function closeEditPanel(page: Page) {
    await editPanel(page).close.click();
    await expect(editPanel(page).panel).toHaveCount(0);
}
