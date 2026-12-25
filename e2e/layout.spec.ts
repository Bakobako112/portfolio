import { expect, test } from "@playwright/test";

const PAGES = [
  "/", "/work/updraft", "/work/windsock", "/work/groundcrew", "/apps/updraft", "/apps/updraft/kestrel",
  "/apps/updraft/cart", "/apps/windsock", "/apps/groundcrew",
];

for (const path of PAGES) {
  test(`${path} fits the screen and logs no errors`, async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}

for (const path of ["/nothing-here", "/work/nope", "/apps/updraft/nope"]) {
  test(`${path} is a 404 with a way back`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("link", { name: "Go to the home page" })).toBeVisible();
  });
}
