import type { Page } from "@playwright/test";

const IOS_ONLY = /\(-webkit-touch-callout:\s*none\)/g;

// Chromium skips the styles that only apply on iOS, so this turns them on.
export async function applyIosStyles(page: Page) {
    await page.route("**/*.css", async (route) => {
        const response = await route.fetch();
        const css = await response.text();
        await route.fulfill({
            response,
            body: css.replace(IOS_ONLY, "(display: block)"),
        });
    });
}
