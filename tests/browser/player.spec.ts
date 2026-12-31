import { expect, test, type Page } from "@playwright/test";
import { breakAudio, stubAudio } from "./fixtures/audio";
import {
    currentTime,
    expectPlaying,
    isPaused,
    playingIndex,
    seekTo,
    songButton,
    startSong,
} from "./fixtures/player";

function playerBar(page: Page) {
    const bar = page
        .locator("footer")
        .filter({ has: page.getByRole("group", { name: "Seek" }) });
    return {
        bar,
        play: bar.getByRole("button", { name: "Play", exact: true }),
        pause: bar.getByRole("button", { name: "Pause", exact: true }),
        shuffle: bar.getByRole("button", { name: "Shuffle" }),
        previous: bar.getByRole("button", { name: "Previous" }),
        next: bar.getByRole("button", { name: "Next" }),
        repeat: bar.getByRole("button", { name: /^Repeat/ }),
        seek: bar.getByRole("group", { name: "Seek" }).getByRole("slider"),
    };
}

test.describe("with working audio", () => {
    test.beforeEach(async ({ page }) => {
        await stubAudio(page);
        await page.goto("/");
    });

    test("playing another song replaces the first", async ({ page }) => {
        await startSong(page, 0);
        await expect(songButton(page, 0)).toHaveAccessibleName(/^Pause /);

        await startSong(page, 1);
        await expect(songButton(page, 1)).toHaveAccessibleName(/^Pause /);
        await expect(songButton(page, 0)).toHaveAccessibleName(/^Play /);
    });

    test("clicking the current song pauses and resumes it", async ({
        page,
    }) => {
        await startSong(page, 0);

        await songButton(page, 0).click();
        await expect(songButton(page, 0)).toHaveAccessibleName(/^Play /);
        expect(await isPaused(page)).toBe(true);

        await songButton(page, 0).click();
        await expect(songButton(page, 0)).toHaveAccessibleName(/^Pause /);
        expect(await isPaused(page)).toBe(false);
    });

    // A focused button also reacts to Space, which could undo the pause or start its song.
    for (const [focused, index] of [
        ["the current song", 0],
        ["another song", 1],
    ] as const) {
        test(`Space pauses once with ${focused} focused`, async ({ page }) => {
            await startSong(page, 0);
            await songButton(page, index).focus();
            await page.keyboard.press("Space");

            await expect(playerBar(page).play).toBeVisible();
            expect(await isPaused(page)).toBe(true);

            await page.keyboard.press("Space");
            await expect(songButton(page, 0)).toHaveAccessibleName(/^Pause /);
            expect(await isPaused(page)).toBe(false);
        });
    }

    test("Space and arrow keys in the search box don't control the player", async ({
        page,
    }) => {
        await startSong(page, 0);
        await playerBar(page).pause.click();
        await seekTo(page, 10);

        const search = page.getByRole("searchbox");
        await search.click();
        await page.keyboard.type("a b");
        await page.keyboard.press("ArrowLeft");

        await expect(search).toHaveValue("a b");
        expect(await isPaused(page)).toBe(true);
        expect(await currentTime(page)).toBe(10);
    });

    test("arrow keys seek by 5 seconds and stop at the start", async ({
        page,
    }) => {
        await startSong(page, 0);
        await playerBar(page).pause.click();
        await seekTo(page, 6);

        await page.keyboard.press("ArrowRight");
        expect(await currentTime(page)).toBeCloseTo(11);
        await page.keyboard.press("ArrowLeft");
        await page.keyboard.press("ArrowLeft");
        expect(await currentTime(page)).toBeCloseTo(1);
        await page.keyboard.press("ArrowLeft");
        expect(await currentTime(page)).toBe(0);
    });

    test("arrow keys on the seek bar only move it by its own step", async ({
        page,
    }) => {
        const { pause, seek } = playerBar(page);
        await startSong(page, 0);
        await pause.click();
        await seekTo(page, 10);
        await expect(seek).toHaveAttribute("aria-valuetext", "0:10 of 0:30");

        await seek.focus();
        await page.keyboard.press("ArrowRight");
        await expect.poll(() => currentTime(page)).toBeCloseTo(10.1);
    });

    // Clicking a slider leaves it focused, and it's an <input> like the search box.
    for (const name of ["Seek", "Volume"]) {
        test(`Space still pauses after using the ${name} slider`, async ({
            page,
        }) => {
            const { bar, pause, play } = playerBar(page);
            await startSong(page, 0);
            const slider = bar.getByRole("group", { name });
            await slider.click();
            await expect(slider.getByRole("slider")).toBeFocused();

            await page.keyboard.press("Space");
            await expect(play).toBeVisible();
            expect(await isPaused(page)).toBe(true);

            // The arrow keys still belong to the slider, so they don't skip 5 seconds.
            await seekTo(page, 10);
            await page.keyboard.press("ArrowRight");
            await expect
                .poll(() => currentTime(page))
                .toBeCloseTo(name === "Seek" ? 10.1 : 10);

            await page.keyboard.press("Space");
            await expect(pause).toBeVisible();
            expect(await isPaused(page)).toBe(false);
        });
    }

    for (const [list, path] of [
        ["all songs", "/"],
        ["an era", "/era/views"],
    ] as const) {
        test(`next and previous move through ${list} in page order`, async ({
            page,
        }) => {
            const { next, previous } = playerBar(page);
            await page.goto(path);
            await startSong(page, 0);

            await next.click();
            await expectPlaying(page, 1);
            await next.click();
            await expectPlaying(page, 2);
            await previous.click();
            await expectPlaying(page, 1);
        });
    }

    test("shuffle in the player bar shuffles all songs and can be turned off", async ({
        page,
    }) => {
        const { next, shuffle } = playerBar(page);
        await startSong(page, 0);
        await shuffle.click();
        await expect(shuffle).toHaveAttribute("aria-pressed", "true");
        await expectPlaying(page, 0);

        // With this many songs, three in page order can't be put down to chance.
        const order = [0];
        for (let skips = 0; skips < 3; skips++) {
            await next.click();
            await expect.poll(() => playingIndex(page)).not.toBe(order.at(-1));
            order.push(await playingIndex(page));
        }
        expect(order).not.toEqual([0, 1, 2, 3]);

        await startSong(page, 5);
        await shuffle.click();
        await expect(shuffle).toHaveAttribute("aria-pressed", "false");
        await expectPlaying(page, 5);
        await next.click();
        await expectPlaying(page, 6);
    });

    test("shuffle is left of previous, with play centered over the seek bar", async ({
        page,
    }) => {
        const { bar, pause, previous, shuffle } = playerBar(page);
        await startSong(page, 0);
        const seek = bar.getByRole("group", { name: "Seek" });
        const [shuffleBox, previousBox, pauseBox, seekBox] = await Promise.all(
            [shuffle, previous, pause, seek].map(async (locator) => {
                const box = await locator.boundingBox();
                if (!box) throw new Error("Not on screen");
                return box;
            }),
        );

        expect(shuffleBox.x + shuffleBox.width).toBeLessThanOrEqual(
            previousBox.x,
        );
        expect(pauseBox.x + pauseBox.width / 2).toBeCloseTo(
            seekBox.x + seekBox.width / 2,
            0,
        );
    });

    test("previous restarts a song that is more than 3 seconds in", async ({
        page,
    }) => {
        const { pause, previous } = playerBar(page);
        await startSong(page, 1);
        await pause.click();
        await seekTo(page, 10);

        await previous.click();
        await expectPlaying(page, 1);
        expect(await currentTime(page)).toBeLessThan(3);

        await previous.click();
        await expectPlaying(page, 0);
    });

    test("previous restarts the first song however far in it is", async ({
        page,
    }) => {
        const { pause, previous } = playerBar(page);
        await startSong(page, 0);
        await pause.click();
        await seekTo(page, 2.5);

        await previous.click();
        await expectPlaying(page, 0);
        expect(await currentTime(page)).toBeLessThan(2.5);
    });

    test("the next song plays when one ends", async ({ page }) => {
        await startSong(page, 0);
        await seekTo(page, 29.5);

        await expectPlaying(page, 1);
        expect(await currentTime(page)).toBeLessThan(29);
    });

    test("dragging a paused song to its end doesn't start the next one", async ({
        page,
    }) => {
        const { pause, play } = playerBar(page);
        await startSong(page, 0);
        await pause.click();
        await seekTo(page, 30);
        // The spec fires this even though the song is paused, but Chromium doesn't.
        await page
            .locator("audio")
            .evaluate((audio) => audio.dispatchEvent(new Event("ended")));

        await expect(play).toBeVisible();
        expect(await isPaused(page)).toBe(true);
        expect(await currentTime(page)).toBe(30);
    });

    test("next is disabled on the last song, and playback stops after it", async ({
        page,
    }) => {
        const { next, play } = playerBar(page);
        await startSong(page, -2);
        await next.focus();
        await page.keyboard.press("Enter");
        await expectPlaying(page, -1);
        await expect(next).toBeDisabled();
        await expect(next).toBeFocused();

        await seekTo(page, 29.5);
        await expect(play).toBeVisible();
        await expect(songButton(page, -1)).toHaveAccessibleName(/^Play /);
        expect(await isPaused(page)).toBe(true);
    });

    test("a search result continues through every song, not just the results", async ({
        page,
    }) => {
        const songs = page.getByRole("main").getByRole("listitem");
        const search = page.getByRole("searchbox");
        const total = await songs.count();
        const firstWord = (
            await songs.first().locator("p").first().innerText()
        ).split(" ")[0];

        // Nothing follows the last result, so next would be disabled if it used the results.
        await search.fill(firstWord);
        await expect(songs).not.toHaveCount(total);
        await startSong(page, -1);
        await search.fill("");
        await expect(songs).toHaveCount(total);

        const index = await playingIndex(page);
        await playerBar(page).next.click();
        await expectPlaying(page, index + 1);
    });

    test("changing pages doesn't change what plays next", async ({ page }) => {
        await startSong(page, 0);
        await page.getByRole("link", { name: /^Views/ }).click();
        await expect(
            page.getByRole("heading", { name: "Views" }),
        ).toBeVisible();

        await playerBar(page).next.click();
        await page.locator('a[href="/"]').first().click();
        await expect(
            page.getByRole("heading", { name: "All songs" }),
        ).toBeAttached();
        await expectPlaying(page, 1);
    });
});

// Playwright can't press a lock screen or headphone button, so this calls what they call.
test("lock screen and headphone buttons skip songs", async ({ page }) => {
    await page.addInitScript(() => {
        const handlers: Record<string, unknown> = {};
        navigator.mediaSession.setActionHandler = (action, handler) => {
            handlers[action] = handler;
        };
        Object.assign(window, { mediaHandlers: handlers });
    });
    const press = (action: MediaSessionAction) =>
        page.evaluate((action) => {
            const { mediaHandlers } = window as unknown as {
                mediaHandlers: Record<string, (() => void) | null>;
            };
            mediaHandlers[action]?.();
            return Boolean(mediaHandlers[action]);
        }, action);

    await stubAudio(page);
    await page.goto("/");
    await startSong(page, -2);

    expect(await press("nexttrack")).toBe(true);
    await expectPlaying(page, -1);
    expect(await press("nexttrack")).toBe(false);

    await playerBar(page).pause.click();
    await seekTo(page, 0);
    expect(await press("previoustrack")).toBe(true);
    await expectPlaying(page, -2);
    // The last song has a next one while repeating.
    await playerBar(page).repeat.click();
    expect(await press("nexttrack")).toBe(true);
    await expectPlaying(page, -1);
    expect(await press("nexttrack")).toBe(true);
    await expectPlaying(page, 0);
    // iOS shows these instead of next and previous if they are set.
    expect(await press("seekforward")).toBe(false);
    expect(await press("seekbackward")).toBe(false);
});

test("autoplay stops with a message when the next song fails to load", async ({
    page,
}) => {
    await stubAudio(page);
    await page.goto("/");
    await startSong(page, 0);
    await breakAudio(page);
    await seekTo(page, 29.5);

    const { bar, next, play } = playerBar(page);
    await expect(bar.getByText("Couldn't play this song")).toBeVisible();
    await expect(play).toBeVisible();
    await expect(songButton(page, 1)).toHaveAccessibleName(/^Play /);

    await stubAudio(page);
    await next.click();
    await expectPlaying(page, 2);
});

test("a song that fails to load says so and can be retried", async ({
    page,
}) => {
    await breakAudio(page);
    await page.goto("/");
    await songButton(page, 0).click();

    const { bar, play } = playerBar(page);
    const message = bar.getByText("Couldn't play this song");
    await expect(message).toBeVisible();
    await expect(play).toBeVisible();
    await expect(songButton(page, 0)).toHaveAccessibleName(/^Play /);

    await stubAudio(page);
    await play.click();
    await expect.poll(() => currentTime(page)).toBeGreaterThan(0);
    await expect(message).toBeHidden();
});
