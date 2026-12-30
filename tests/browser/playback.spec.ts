import { expect, test } from "@playwright/test";

test("find a song, play it, and keep listening on another page", async ({
    page,
}) => {
    const errors: Error[] = [];
    page.on("pageerror", (error) => errors.push(error));

    await page.goto("/");
    const songs = page.getByRole("main").getByRole("listitem");
    const title = await songs.first().locator("p").first().innerText();
    const total = await songs.count();

    await page.getByRole("searchbox").fill(title);
    await expect(songs).not.toHaveCount(total);
    const song = songs.filter({ hasText: title }).first();
    await song.getByRole("button", { name: /^Play / }).click();

    // The Pause button shows even if the file never loads, so check the time instead.
    const audio = page.locator("audio");
    const currentTime = () =>
        audio.evaluate((element: HTMLAudioElement) => element.currentTime);
    await expect.poll(currentTime).toBeGreaterThan(0);

    const before = await currentTime();
    await page.getByRole("link", { name: /^Views/ }).click();
    await expect(page.getByRole("heading", { name: "Views" })).toBeVisible();
    await expect.poll(currentTime).toBeGreaterThan(before);

    expect(errors).toEqual([]);
});
