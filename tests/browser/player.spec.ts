import { expect, test, type Page } from "@playwright/test";
import { breakAudio, stubAudio } from "./fixtures/audio";
import {
    currentTime,
    isPaused,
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

    test("the player stops when a song ends", async ({ page }) => {
        await startSong(page, 0);
        await seekTo(page, 29.5);

        await expect(playerBar(page).play).toBeVisible();
        await expect(songButton(page, 0)).toHaveAccessibleName(/^Play /);
        await expect(songButton(page, 1)).toHaveAccessibleName(/^Play /);
    });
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
