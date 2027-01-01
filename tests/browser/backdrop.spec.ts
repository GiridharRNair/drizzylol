import { expect, test, type Page } from "@playwright/test";
import { stubAudio } from "./fixtures/audio";
import { applyIosStyles } from "./fixtures/ios";
import { startSong } from "./fixtures/player";

test.use({ hasTouch: true, isMobile: true });

test.beforeEach(async ({ page }) => {
    await stubAudio(page);
    await applyIosStyles(page);
    await page.goto("/");
});

async function scrollTo(page: Page, y: number) {
    await page.evaluate((y) => window.scrollTo(0, y), y);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(y);
}

async function expectBackdropToCoverScreen(page: Page) {
    const backdrop = page.locator('[data-slot="drawer-overlay"]');
    // Without this the iOS styles aren't on, and the test would prove nothing.
    await expect(backdrop).toHaveCSS("position", "absolute");

    const { top, bottom, screen } = await backdrop.evaluate((element) => {
        const { top, bottom } = element.getBoundingClientRect();
        return { top, bottom, screen: window.innerHeight };
    });
    expect(top).toBeLessThanOrEqual(0);
    expect(bottom).toBeGreaterThanOrEqual(screen);
}

// Part of a screen, where the backdrop used to stop partway, and several screens.
const SCROLLS = [0, 300, 3000];

test.describe("on an iPhone", () => {
    test.use({ viewport: { width: 393, height: 659 } });

    for (const y of SCROLLS) {
        test(`the song menu's backdrop covers the screen when scrolled ${y}px`, async ({
            page,
        }) => {
            await scrollTo(page, y);
            const menus = page
                .getByRole("main")
                .getByRole("button", { name: /^More options for / });
            // One that is already on screen, so that tapping it doesn't scroll the page.
            const onScreen = await menus.evaluateAll((buttons) =>
                buttons.findIndex(
                    (button) =>
                        button.getBoundingClientRect().top >
                        window.innerHeight / 3,
                ),
            );
            await menus.nth(onScreen).tap();

            await expect(
                page.getByRole("button", { name: "Add to queue" }),
            ).toBeVisible();
            expect(await page.evaluate(() => window.scrollY)).toBe(y);
            await expectBackdropToCoverScreen(page);
        });
    }
});

test.describe("on an iPad", () => {
    test.use({ viewport: { width: 820, height: 1106 } });

    for (const y of SCROLLS) {
        test(`the backdrop behind Up next covers the screen when scrolled ${y}px`, async ({
            page,
        }) => {
            await startSong(page, 0);
            await scrollTo(page, y);
            await page.getByRole("button", { name: "Queue" }).tap();

            await expect(
                page.getByRole("dialog", { name: "Up next" }),
            ).toBeVisible();
            expect(await page.evaluate(() => window.scrollY)).toBe(y);
            await expectBackdropToCoverScreen(page);
        });
    }
});
