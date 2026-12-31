import { expect, test, type Page } from "@playwright/test";
import { stubAudio } from "./fixtures/audio";
import {
    currentTime,
    expectPlaying,
    isPaused,
    playingIndex,
    seekTo,
    songButton,
    startSong,
} from "./fixtures/player";

function collectionButtons(page: Page, name: string) {
    const button = (action: string) =>
        page.getByRole("button", { name: `${action} ${name}`, exact: true });
    return {
        play: button("Play"),
        pause: button("Pause"),
        // The player has a Shuffle button too.
        shuffle: page
            .locator("section")
            .getByRole("button", { name: "Shuffle", exact: true }),
    };
}

function skipButton(page: Page, name: "Next" | "Previous") {
    return page.locator("footer").getByRole("button", { name });
}

function songs(page: Page) {
    return page.getByRole("main").getByRole("listitem");
}

async function openPage(page: Page, link: RegExp, heading: string) {
    await page.getByRole("link", { name: link }).first().click();
    await expect(page.getByRole("heading", { name: heading })).toBeAttached();
}

// Skips through to the last song, noting each song's position on the page.
async function playThrough(page: Page) {
    const next = skipButton(page, "Next");
    const order = [await playingIndex(page)];
    while (await next.isEnabled()) {
        await next.click();
        await expect.poll(() => playingIndex(page)).not.toBe(order.at(-1));
        order.push(await playingIndex(page));
    }
    return order;
}

test.beforeEach(({ page }) => stubAudio(page));

test("Play starts at the first song and continues in page order", async ({
    page,
}) => {
    await page.goto("/era/views");
    await collectionButtons(page, "Views").play.click();
    await expectPlaying(page, 0);

    // One song ending by itself, then the rest by skipping.
    await seekTo(page, 29.5);
    await expectPlaying(page, 1);
    const total = await songs(page).count();
    expect(await playThrough(page)).toEqual(
        Array.from({ length: total - 1 }, (_, i) => i + 1),
    );
});

test("Play becomes Pause while the era plays, and resumes where it paused", async ({
    page,
}) => {
    await page.goto("/era/views");
    const { play, pause } = collectionButtons(page, "Views");
    // Playing a song from the page plays the era too.
    await startSong(page, 1);
    await expect(play).toHaveCount(0);

    await pause.click();
    await expect(play).toBeVisible();
    expect(await isPaused(page)).toBe(true);

    await seekTo(page, 10);
    await play.click();
    await expect(pause).toBeVisible();
    await expectPlaying(page, 1);
    expect(await currentTime(page)).toBeGreaterThanOrEqual(10);
});

// 16 songs, so two shuffles matching by chance isn't a concern.
test("Shuffle plays every song once, in a new order each time", async ({
    page,
}) => {
    await page.goto("/era/certified-lover-boy");
    const { play, shuffle } = collectionButtons(page, "Certified Lover Boy");
    const total = await songs(page).count();
    const pageOrder = Array.from({ length: total }, (_, i) => i);

    await shuffle.click();
    await play.click();
    await expect.poll(() => playingIndex(page)).not.toBe(-1);
    const first = await playThrough(page);
    expect(first).not.toEqual(pageOrder);
    expect(first.toSorted((a, b) => a - b)).toEqual(pageOrder);

    await skipButton(page, "Previous").click();
    await expectPlaying(page, first.at(-2)!);

    // Turning it off and on again shuffles again, starting from the current song.
    await shuffle.click();
    await shuffle.click();
    const second = await playThrough(page);
    expect(second[0]).toBe(first.at(-2));
    expect(second).not.toEqual([
        first.at(-2),
        ...first.filter((song) => song !== first.at(-2)),
    ]);
    expect(second.toSorted((a, b) => a - b)).toEqual(pageOrder);
});

test("turning Shuffle on and off doesn't interrupt the song", async ({
    page,
}) => {
    await page.goto("/era/views");
    const { shuffle } = collectionButtons(page, "Views");
    await startSong(page, 1);
    await seekTo(page, 10);
    await expect(shuffle).toHaveAttribute("aria-pressed", "false");

    for (const pressed of ["true", "false"]) {
        await shuffle.click();
        await expect(shuffle).toHaveAttribute("aria-pressed", pressed);
        await expectPlaying(page, 1);
        expect(await currentTime(page)).toBeGreaterThanOrEqual(10);
    }

    // Back in page order from the song that is playing.
    await skipButton(page, "Next").click();
    await expectPlaying(page, 2);
});

test("Shuffle never starts the music by itself", async ({ page }) => {
    await page.goto("/era/views");
    const { play, pause, shuffle } = collectionButtons(page, "Views");

    // Before anything has played, and then with the era paused.
    await shuffle.click();
    await expect(shuffle).toHaveAttribute("aria-pressed", "true");
    await expect(play).toBeVisible();
    await expect(skipButton(page, "Next")).toHaveCount(0);
    expect(await isPaused(page)).toBe(true);

    await startSong(page, 1);
    await pause.click();
    await shuffle.click();
    await expect(shuffle).toHaveAttribute("aria-pressed", "false");
    await expect(play).toBeVisible();
    expect(await isPaused(page)).toBe(true);
});

test("the era page and the player share one Shuffle setting", async ({
    page,
}) => {
    await page.goto("/era/views");
    const views = collectionButtons(page, "Views");
    const player = page
        .locator("footer")
        .getByRole("button", { name: "Shuffle" });
    await views.shuffle.click();
    await views.play.click();
    await expect(player).toHaveAttribute("aria-pressed", "true");

    await player.click();
    await expect(player).toHaveAttribute("aria-pressed", "false");
    await expect(views.shuffle).toHaveAttribute("aria-pressed", "false");

    await player.click();
    await openPage(page, /^Scorpion/, "Scorpion");
    const scorpion = collectionButtons(page, "Scorpion");
    await expect(scorpion.shuffle).toHaveAttribute("aria-pressed", "true");
});

test("Shuffle stays on when picking another song or changing pages", async ({
    page,
}) => {
    await page.goto("/era/views");
    const { shuffle } = collectionButtons(page, "Views");
    await startSong(page, 0);
    await shuffle.click();

    await openPage(page, /^Scorpion/, "Scorpion");
    await openPage(page, /^Views/, "Views");
    await expect(shuffle).toHaveAttribute("aria-pressed", "true");

    // The rest of the era still follows, whichever song is picked.
    await startSong(page, -1);
    await expect(shuffle).toHaveAttribute("aria-pressed", "true");
    const total = await songs(page).count();
    const order = await playThrough(page);
    expect(order[0]).toBe(total - 1);
    expect(order.toSorted((a, b) => a - b)).toEqual(
        Array.from({ length: total }, (_, i) => i),
    );
});

test("the Shuffle icon is the theme color only while it is on", async ({
    page,
}) => {
    // The real theme color can be close to the text color, so use one that isn't.
    const THEME = "rgb(255, 0, 0)";
    await page.goto("/era/views");
    await page.addStyleTag({ content: `:root { --primary: ${THEME}; }` });
    const { shuffle } = collectionButtons(page, "Views");
    const icon = shuffle.locator("svg");
    const text = await page
        .getByRole("heading", { name: "Views" })
        .evaluate((heading) => getComputedStyle(heading).color);
    await expect(icon).toHaveCSS("color", text);

    // The pointer stays on the button, so these are its colors while hovered.
    await shuffle.click();
    await expect(icon).toHaveCSS("color", THEME);
    await shuffle.click();
    await expect(icon).toHaveCSS("color", text);
    await expect(shuffle).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
});

test("Play switches to the era when its first song is playing from all songs", async ({
    page,
}) => {
    await page.goto("/era/views");
    const href = await songs(page)
        .first()
        .getByRole("link", { name: /^Download / })
        .getAttribute("href");
    await page.goto("/");
    await songs(page)
        .filter({ has: page.locator(`a[href="${href}"]`) })
        .getByRole("button", { name: /^Play / })
        .click();
    await expect.poll(() => currentTime(page)).toBeGreaterThan(0);

    await openPage(page, /^Views/, "Views");
    const { play, pause } = collectionButtons(page, "Views");
    await expect(songButton(page, 0)).toHaveAccessibleName(/^Pause /);
    // Its song is playing, but the era isn't.
    await expect(pause).toHaveCount(0);
    await play.click();
    await expect(pause).toBeVisible();
    await expectPlaying(page, 0);
    await skipButton(page, "Next").click();
    await expectPlaying(page, 1);
});

test("only the era that is playing shows Pause, even after changing pages", async ({
    page,
}) => {
    await page.goto("/era/views");
    await collectionButtons(page, "Views").play.click();
    await expectPlaying(page, 0);

    await openPage(page, /^Scorpion/, "Scorpion");
    await expect(collectionButtons(page, "Scorpion").play).toBeVisible();

    await openPage(page, /^Views/, "Views");
    await expect(collectionButtons(page, "Views").pause).toBeVisible();
});

test("Play starts over once the last song has ended", async ({ page }) => {
    await page.goto("/era/views");
    await startSong(page, -1);
    await seekTo(page, 29.5);

    const { play } = collectionButtons(page, "Views");
    await expect(play).toBeVisible();
    await play.click();
    await expectPlaying(page, 0);
});

test("Play shuffles again once a shuffled era has ended", async ({ page }) => {
    await page.goto("/era/views");
    const { play, shuffle } = collectionButtons(page, "Views");
    await shuffle.click();
    await play.click();
    await expect.poll(() => playingIndex(page)).not.toBe(-1);
    await playThrough(page);
    await seekTo(page, 29.5);

    await expect(play).toBeVisible();
    await play.click();
    await expect.poll(() => currentTime(page)).toBeLessThan(29);
    await expect(shuffle).toHaveAttribute("aria-pressed", "true");
    await expect(skipButton(page, "Next")).toBeEnabled();
});

test.describe("on a narrow phone", () => {
    test.use({
        viewport: { width: 320, height: 640 },
        hasTouch: true,
        isMobile: true,
    });

    test("both buttons work and fit side by side", async ({ page }) => {
        await page.goto("/era/views");
        const { play, pause, shuffle } = collectionButtons(page, "Views");
        await expect(play).toBeInViewport({ ratio: 1 });
        await expect(shuffle).toBeInViewport({ ratio: 1 });
        expect((await play.boundingBox())!.y).toBe(
            (await shuffle.boundingBox())!.y,
        );
        expect(
            await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBe(320);

        await play.tap();
        await expectPlaying(page, 0);
        await pause.tap();
        await expect(play).toBeVisible();
        expect(await isPaused(page)).toBe(true);

        await shuffle.tap();
        await expect(shuffle).toHaveAttribute("aria-pressed", "true");
        await play.tap();
        await expectPlaying(page, 0);
    });
});
