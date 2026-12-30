import { expect, test } from "@playwright/test";

for (const [action, clear] of [
    ["Escape", "Escape"],
    ["the clear button", null],
] as const) {
    test(`${action} clears the search`, async ({ page }) => {
        await page.goto("/");
        const search = page.getByRole("searchbox");
        const songs = page.getByRole("main").getByRole("listitem");
        const total = await songs.count();

        await search.fill("zzzzzz");
        await expect(page.getByText("No songs")).toBeVisible();

        if (clear) await search.press(clear);
        else await page.getByRole("button", { name: "Clear search" }).click();
        await expect(search).toHaveValue("");
        await expect(songs).toHaveCount(total);
    });
}

test("the list view stays on when changing pages", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Show as list" }).click();

    await page.getByRole("link", { name: /^Views/ }).click();
    await expect(page.getByRole("heading", { name: "Views" })).toBeVisible();
    await expect(
        page.getByRole("button", { name: "Show as grid" }),
    ).toBeVisible();
});
