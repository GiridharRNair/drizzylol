import { devices, expect, test, type Page } from "@playwright/test";
import { breakAudio, stubAudio } from "./fixtures/audio";
import {
    currentTime,
    isPaused,
    seekTo,
    songButton,
    startSong,
} from "./fixtures/player";

test.use(devices["Pixel 7"]);

function mobilePlayer(page: Page) {
    const openButton = page.getByRole("button", { name: /^Open player: / });
    const bar = page.locator("footer").filter({ has: openButton });
    const full = page.getByRole("dialog");
    return {
        openButton,
        bar: bar.locator("> div"),
        barPlay: bar.getByRole("button", { name: "Play", exact: true }),
        barPause: bar.getByRole("button", { name: "Pause", exact: true }),
        full,
        fullPlay: full.getByRole("button", { name: "Play", exact: true }),
        fullPause: full.getByRole("button", { name: "Pause", exact: true }),
        fullShuffle: full.getByRole("button", { name: "Shuffle" }),
        fullPrevious: full.getByRole("button", { name: "Previous" }),
        fullNext: full.getByRole("button", { name: "Next" }),
        fullRepeat: full.getByRole("button", { name: /^Repeat/ }),
        close: full.getByRole("button", { name: "Close player" }),
        queue: full.getByRole("button", { name: "Queue" }),
        seek: full.getByRole("group", { name: "Seek" }).getByRole("slider"),
    };
}

type Point = { x: number; y: number };

// Playwright can only tap, so drags are sent to Chromium as real touch input.
async function drag(page: Page, from: Point, to: Point) {
    const client = await page.context().newCDPSession(page);
    const steps = 10;
    await client.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [from],
    });
    for (let step = 1; step <= steps; step++)
        await client.send("Input.dispatchTouchEvent", {
            type: "touchMove",
            touchPoints: [
                {
                    x: from.x + ((to.x - from.x) * step) / steps,
                    y: from.y + ((to.y - from.y) * step) / steps,
                },
            ],
        });
    await client.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
    });
}

async function box(locator: ReturnType<Page["locator"]>) {
    const box = await locator.boundingBox();
    if (!box) throw new Error("Not on screen");
    return box;
}

// The player slides up when it opens, so wait until it has stopped moving.
async function openPlayer(page: Page) {
    const { openButton, full } = mobilePlayer(page);
    await openButton.tap();
    await expect.poll(async () => (await box(full)).y).toBe(0);
}

test.describe("with working audio", () => {
    test.beforeEach(async ({ page }) => {
        await stubAudio(page);
        await page.goto("/");
        await startSong(page, 0);
    });

    test("play/pause on the bar doesn't open the full-screen player", async ({
        page,
    }) => {
        const { barPlay, barPause, full } = mobilePlayer(page);

        await barPause.tap();
        await expect(barPlay).toBeVisible();
        expect(await isPaused(page)).toBe(true);

        await barPlay.tap();
        await expect(barPause).toBeVisible();
        expect(await isPaused(page)).toBe(false);
        await expect(full).toHaveCount(0);
    });

    test("only the full-screen player has shuffle, next, previous and repeat, and skipping changes the song it shows", async ({
        page,
    }) => {
        const { bar, full, fullNext, fullPrevious } = mobilePlayer(page);
        const titles = page
            .getByRole("main")
            .getByRole("listitem")
            .locator("p:first-child");
        const [first, second] = (await titles.allTextContents()).slice(0, 2);

        // Like Spotify's, the bar has only play/pause until it is opened.
        await expect(
            bar.getByRole("button", {
                name: /^(Shuffle|Next|Previous|Repeat)/,
            }),
        ).toHaveCount(0);
        await openPlayer(page);
        await expect(full).toHaveAccessibleName(first);
        await fullNext.tap();
        await expect(full).toHaveAccessibleName(second);
        await fullPrevious.tap();
        await expect(full).toHaveAccessibleName(first);
        await expect.poll(() => currentTime(page)).toBeGreaterThan(0);
    });

    test("shuffle is left of previous and toggles without changing the song", async ({
        page,
    }) => {
        const { full, fullPause, fullPrevious, fullShuffle } =
            mobilePlayer(page);
        await openPlayer(page);
        const title = await full.getByRole("heading").textContent();

        const shuffle = await box(fullShuffle);
        const previous = await box(fullPrevious);
        expect(shuffle.x + shuffle.width).toBeLessThanOrEqual(previous.x);
        const pause = await box(fullPause);
        expect(pause.x + pause.width / 2).toBeCloseTo(
            page.viewportSize()!.width / 2,
            0,
        );

        for (const pressed of ["true", "false"]) {
            await fullShuffle.tap();
            await expect(fullShuffle).toHaveAttribute("aria-pressed", pressed);
            await expect(full).toHaveAccessibleName(title!);
            expect(await isPaused(page)).toBe(false);
        }
    });

    test("repeat is right of next and cycles without changing the song", async ({
        page,
    }) => {
        const { full, fullNext, fullRepeat } = mobilePlayer(page);
        await openPlayer(page);
        const title = await full.getByRole("heading").textContent();

        await expect(fullRepeat).toBeInViewport({ ratio: 1 });
        const next = await box(fullNext);
        const repeat = await box(fullRepeat);
        expect(next.x + next.width).toBeLessThanOrEqual(repeat.x);

        await expect(fullRepeat).toHaveAccessibleName("Repeat: off");
        for (const mode of ["all", "one", "off"]) {
            await fullRepeat.tap();
            await expect(fullRepeat).toHaveAccessibleName(`Repeat: ${mode}`);
            await expect(full).toHaveAccessibleName(title!);
            expect(await isPaused(page)).toBe(false);
        }
    });

    test("the bar's bottom border shows how far the song has played", async ({
        page,
    }) => {
        const { bar, barPause } = mobilePlayer(page);
        const progress = bar.locator('[data-slot="player-progress"]');
        await barPause.tap();

        // The mask hides the part of the 30 second song that hasn't played yet.
        await seekTo(page, 7.5);
        await expect(progress).toHaveCSS("mask-image", / 25%,.* 25%\)$/);
        await seekTo(page, 15);
        await expect(progress).toHaveCSS("mask-image", / 50%,.* 50%\)$/);
    });

    test("tapping the bar anywhere else opens the full-screen player", async ({
        page,
    }) => {
        const { bar, full, close } = mobilePlayer(page);
        const { x, y, width, height } = await box(bar);

        for (const point of [
            { x: x + 3, y: y + height / 2 },
            { x: x + width / 2, y: y + 3 },
            { x: x + width - 3, y: y + height / 2 },
        ]) {
            await page.touchscreen.tap(point.x, point.y);
            await expect(full).toBeVisible();
            await close.tap();
            await expect(full).toHaveCount(0);
        }
    });

    for (const [how, dismiss] of [
        ["the close button", (page: Page) => mobilePlayer(page).close.tap()],
        [
            "a swipe down",
            (page: Page) => drag(page, { x: 200, y: 200 }, { x: 200, y: 700 }),
        ],
        ["Escape", (page: Page) => page.keyboard.press("Escape")],
    ] as const) {
        test(`${how} closes the player without interrupting the song`, async ({
            page,
        }) => {
            const interruptions = await page.evaluateHandle(() => {
                const seen: string[] = [];
                for (const name of ["pause", "seeking", "emptied"])
                    document
                        .querySelector("audio")!
                        .addEventListener(name, () => seen.push(name));
                return seen;
            });
            const { full, openButton } = mobilePlayer(page);

            await openPlayer(page);
            await dismiss(page);
            await expect(full).toHaveCount(0);
            await expect(openButton).toBeFocused();

            const time = await currentTime(page);
            await expect.poll(() => currentTime(page)).toBeGreaterThan(time);
            expect(await interruptions.jsonValue()).toEqual([]);
        });
    }

    test("dragging the seek bar seeks and keeps the player open", async ({
        page,
    }) => {
        const { barPause, full, seek } = mobilePlayer(page);
        await barPause.tap();
        await seekTo(page, 3);
        await openPlayer(page);
        await expect(seek).toHaveAttribute("aria-valuetext", "0:03 of 0:30");

        const track = await box(full.getByRole("group", { name: "Seek" }));
        const thumb = await box(full.locator('[data-slot="slider-thumb"]'));
        // Drifts down, which would drag the player down if it counted as a swipe.
        await drag(
            page,
            { x: thumb.x + thumb.width / 2, y: thumb.y + thumb.height / 2 },
            {
                x: track.x + track.width / 2,
                y: page.viewportSize()!.height - 1,
            },
        );

        await expect.poll(() => currentTime(page)).toBeCloseTo(15, 0);
        await expect(full.getByText("0:15")).toBeVisible();
        await expect(full.getByText("0:30")).toBeVisible();
        expect((await box(full)).y).toBe(0);
    });

    test("the player works with a keyboard and has an accessible name", async ({
        page,
    }) => {
        const {
            barPause,
            close,
            full,
            fullNext,
            fullPause,
            fullPlay,
            fullPrevious,
            fullRepeat,
            fullShuffle,
            openButton,
            queue,
            seek,
        } = mobilePlayer(page);
        await barPause.tap();
        await seekTo(page, 10);

        await openButton.focus();
        await page.keyboard.press("Enter");
        await expect(full).toHaveAccessibleName(/./);
        await expect(full).toHaveAccessibleDescription(/./);
        // Focusing the player itself makes screen readers announce the song.
        await expect(full).toBeFocused();

        await page.keyboard.press("Tab");
        await expect(close).toBeFocused();
        await page.keyboard.press("Tab");
        await expect(queue).toBeFocused();
        await page.keyboard.press("Tab");
        await expect(seek).toBeFocused();
        await expect(seek).toHaveAccessibleName("Seek");
        await page.keyboard.press("ArrowRight");
        await expect.poll(() => currentTime(page)).toBeCloseTo(10.1);

        await page.keyboard.press("Tab");
        await expect(fullShuffle).toBeFocused();
        await page.keyboard.press("Tab");
        await expect(fullPrevious).toBeFocused();
        await page.keyboard.press("Tab");
        await expect(fullPlay).toBeFocused();
        await page.keyboard.press("Space");
        await expect(fullPause).toBeVisible();
        expect(await isPaused(page)).toBe(false);

        await page.keyboard.press("Tab");
        await expect(fullNext).toBeFocused();
        await page.keyboard.press("Tab");
        await expect(fullRepeat).toBeFocused();

        // Focus stays inside the player until it closes.
        await page.keyboard.press("Tab");
        await expect(close).toBeFocused();
        await page.keyboard.press("Enter");
        await expect(full).toHaveCount(0);
        await expect(openButton).toBeFocused();
    });

    test("the bar stays clear of the end of the page and the home indicator", async ({
        page,
    }) => {
        const HOME_INDICATOR = 34;
        const client = await page.context().newCDPSession(page);
        await client.send("Emulation.setSafeAreaInsetsOverride", {
            insets: { bottom: HOME_INDICATOR },
        });
        const lastLink = page.getByRole("link", { name: "Privacy Policy" });
        await page.evaluate(() =>
            window.scrollTo(0, document.body.scrollHeight),
        );
        await expect(lastLink).toBeInViewport({ ratio: 1 });

        const bar = await box(mobilePlayer(page).bar);
        const link = await box(lastLink);
        expect(link.y + link.height).toBeLessThanOrEqual(bar.y);
        expect(bar.y + bar.height).toBeLessThanOrEqual(
            page.viewportSize()!.height - HOME_INDICATOR,
        );
    });
});

test("a song that fails to load says so in both views and can be retried", async ({
    page,
}) => {
    await breakAudio(page);
    await page.goto("/");
    await songButton(page, 0).click();

    const { bar, full, fullPlay, openButton } = mobilePlayer(page);
    const message = "Couldn't play this song";
    await expect(bar.getByText(message)).toBeVisible();
    await expect(openButton).toHaveAccessibleName(new RegExp(message));

    // Opened after the error happened, so it can't rely on hearing about it.
    await openPlayer(page);
    await expect(full.getByText(message)).toBeVisible();

    await stubAudio(page);
    await fullPlay.tap();
    await expect.poll(() => currentTime(page)).toBeGreaterThan(0);
    await expect(full.getByText(message)).toHaveCount(0);
});
