import { expect, type Page } from "@playwright/test";

export function songs(page: Page) {
    return page.getByRole("main").getByRole("listitem");
}

export function titles(page: Page) {
    return songs(page).locator("p:first-child").allTextContents();
}

export function player(page: Page) {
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

export async function openMenu(page: Page, index: number) {
    await songs(page)
        .nth(index)
        .getByRole("button", { name: /^More options for / })
        .click();
}

export async function addToQueue(page: Page, ...indexes: number[]) {
    for (const index of indexes) {
        await openMenu(page, index);
        await page.getByRole("menuitem", { name: "Add to queue" }).click();
        await expect(page.getByRole("menu")).toHaveCount(0);
    }
}

export async function addFromDrawer(page: Page, index: number) {
    await openMenu(page, index);
    const add = page.getByRole("button", { name: "Add to queue" });
    await add.tap();
    await expect(add).toHaveCount(0);
}

export function upNextDialog(page: Page) {
    return page.getByRole("dialog", { name: "Up next" });
}

export async function readUpNext(page: Page) {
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

export async function upNext(page: Page) {
    await player(page).queue.click();
    const shown = await readUpNext(page);
    await page.keyboard.press("Escape");
    await expect(upNextDialog(page)).toHaveCount(0);
    return shown;
}
