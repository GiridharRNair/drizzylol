import { expect, type Page } from "@playwright/test";

// Songs are picked by position because the catalog is live and its titles change.
export function songButton(page: Page, index: number) {
    return page
        .getByRole("main")
        .getByRole("listitem")
        .nth(index)
        .getByRole("button", { name: /^(Play|Pause) / });
}

// The position of the song that is playing, or -1 if none is.
export function playingIndex(page: Page) {
    return page
        .getByRole("main")
        .getByRole("listitem")
        .evaluateAll((items) =>
            items.findIndex((item) =>
                item.querySelector('button[aria-label^="Pause "]'),
            ),
        );
}

export function isPaused(page: Page) {
    return page
        .locator("audio")
        .evaluate((audio: HTMLAudioElement) => audio.paused);
}

export function currentTime(page: Page) {
    return page
        .locator("audio")
        .evaluate((audio: HTMLAudioElement) => audio.currentTime);
}

export async function startSong(page: Page, index: number) {
    await songButton(page, index).click();
    await expect.poll(() => currentTime(page)).toBeGreaterThan(0);
}

export async function expectPlaying(page: Page, index: number) {
    await expect(songButton(page, index)).toHaveAccessibleName(/^Pause /);
    await expect.poll(() => currentTime(page)).toBeGreaterThan(0);
    expect(await isPaused(page)).toBe(false);
}

export async function seekTo(page: Page, seconds: number) {
    await page.locator("audio").evaluate((audio: HTMLAudioElement, seconds) => {
        audio.currentTime = seconds;
    }, seconds);
}
