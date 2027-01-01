import type { Page } from "@playwright/test";

export type Point = { x: number; y: number };

// Playwright can only tap, so drags are sent to Chromium as real touch input.
export async function drag(page: Page, from: Point, to: Point) {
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
