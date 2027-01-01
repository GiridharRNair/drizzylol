import { expect, test, type Page } from "@playwright/test";
import { stubAudio } from "./fixtures/audio";
import {
    currentTime,
    expectPlaying,
    isPaused,
    playingIndex,
    seekTo,
    startSong,
} from "./fixtures/player";

function player(page: Page) {
    const button = (name: string | RegExp) =>
        page.locator("footer").getByRole("button", { name });
    return {
        // "Add to playlist" has "play" in it too.
        play: button(/^Play$/),
        shuffle: button("Shuffle"),
        previous: button("Previous"),
        next: button("Next"),
        repeat: button(/^Repeat/),
    };
}

async function turnOnRepeat(page: Page, mode: "all" | "one") {
    const { repeat } = player(page);
    await repeat.click();
    if (mode === "one") await repeat.click();
    await expect(repeat).toHaveAccessibleName(`Repeat: ${mode}`);
}

test.beforeEach(async ({ page }) => {
    await stubAudio(page);
    await page.goto("/era/views");
});

test("the button is right of next, and each mode has its own look and label", async ({
    page,
}) => {
    const { next, repeat } = player(page);
    await startSong(page, 0);
    const nextBox = (await next.boundingBox())!;
    const repeatBox = (await repeat.boundingBox())!;
    expect(nextBox.x + nextBox.width).toBeLessThanOrEqual(repeatBox.x);

    const dot = repeat.locator('[data-slot="repeat-dot"]');
    const one = repeat.locator(".lucide-repeat-1");
    const expectLook = async (mode: "off" | "all" | "one") => {
        await expect(repeat).toHaveAccessibleName(`Repeat: ${mode}`);
        await expect(repeat).toHaveText("");
        await expect(dot).toHaveCount(mode === "off" ? 0 : 1);
        await expect(one).toHaveCount(mode === "one" ? 1 : 0);
    };
    await expectLook("off");
    for (const mode of ["all", "one", "off"] as const) {
        await repeat.click();
        await expectLook(mode);
    }
    await expectPlaying(page, 0);
});

test("repeat all goes back to the first song after the last one", async ({
    page,
}) => {
    const { next, previous } = player(page);
    await startSong(page, -1);
    await expect(next).toBeDisabled();
    await turnOnRepeat(page, "all");

    await seekTo(page, 29.5);
    await expectPlaying(page, 0);

    await previous.click();
    await expectPlaying(page, -1);
    await next.click();
    await expectPlaying(page, 0);
});

test("repeat all keeps the same order when shuffled", async ({ page }) => {
    const { next, shuffle } = player(page);
    await startSong(page, 0);
    await shuffle.click();
    await turnOnRepeat(page, "all");
    const total = await page.getByRole("main").getByRole("listitem").count();

    const played = [0];
    while (played.length < total * 2) {
        await next.click();
        await expect.poll(() => playingIndex(page)).not.toBe(played.at(-1));
        played.push(await playingIndex(page));
    }
    const firstRound = played.slice(0, total);
    expect(new Set(firstRound).size).toBe(total);
    expect(played.slice(total)).toEqual(firstRound);
});

test("repeat one replays the song until another one is picked", async ({
    page,
}) => {
    const { next, previous } = player(page);
    await startSong(page, 1);
    await turnOnRepeat(page, "one");

    for (let replays = 0; replays < 2; replays++) {
        await seekTo(page, 29.5);
        await expect.poll(() => currentTime(page)).toBeLessThan(29);
        await expectPlaying(page, 1);
    }

    await next.click();
    await expectPlaying(page, 2);
    await previous.click();
    await expectPlaying(page, 1);

    // Skipping still leads to another song at either end of the era.
    await previous.click();
    await expectPlaying(page, 0);
    await previous.click();
    await expectPlaying(page, -1);
    await next.click();
    await expectPlaying(page, 0);
});

test("turning repeat one off lets the next song play", async ({ page }) => {
    await startSong(page, 0);
    await turnOnRepeat(page, "one");
    await player(page).repeat.click();

    await seekTo(page, 29.5);
    await expectPlaying(page, 1);
});

test("the mode stays when changing songs or pages, and resets on reload", async ({
    page,
}) => {
    const { next, repeat } = player(page);
    await startSong(page, 0);
    await turnOnRepeat(page, "one");

    await next.click();
    await startSong(page, 3);
    await expect(repeat).toHaveAccessibleName("Repeat: one");

    await page
        .getByRole("link", { name: /^Scorpion/ })
        .first()
        .click();
    await expect(
        page.getByRole("heading", { name: "Scorpion" }),
    ).toBeAttached();
    await startSong(page, 0);
    await expect(repeat).toHaveAccessibleName("Repeat: one");

    await page.reload();
    await startSong(page, 0);
    await expect(repeat).toHaveAccessibleName("Repeat: off");
});

test("the era's Play starts over when repeat all is turned on after the end", async ({
    page,
}) => {
    await startSong(page, -1);
    await seekTo(page, 29.5);
    await expect(player(page).play).toBeVisible();

    await turnOnRepeat(page, "all");
    expect(await isPaused(page)).toBe(true);
    await page.getByRole("button", { name: "Play Views", exact: true }).click();
    await expectPlaying(page, 0);
});
