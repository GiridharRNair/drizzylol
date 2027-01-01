import type { Locator, Page } from "@playwright/test";

export async function centerOf(handle: Locator) {
    const box = await handle.boundingBox();
    if (!box) throw new Error("Not on screen");
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

// Takes hold of a row by its handle and moves it over another one, without letting go.
export async function dragOver(page: Page, from: Locator, to: Locator) {
    const start = await centerOf(from);
    const end = await centerOf(to);
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(end.x, end.y, { steps: 5 });
}
