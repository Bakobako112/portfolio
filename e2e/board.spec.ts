import { expect, test, type Page } from "@playwright/test";

const column = (page: Page, name: string) => page.getByRole("region", { name });
const saved = (page: Page) => page.waitForResponse((r) => r.request().method() === "POST" && r.url().includes("groundcrew"));

test("cards move between columns with the mouse, and stay there", async ({ page }) => {
  await page.goto("/apps/groundcrew");
  const card = page.getByRole("button", { name: /Mend the stall banner/ });
  const target = column(page, "Waiting").getByRole("button", { name: /Yellow and teal/ });
  const [from, to] = [(await card.boundingBox())!, (await target.boundingBox())!];
  await page.mouse.move(from.x + 40, from.y + 20);
  await page.mouse.down();
  await page.mouse.move(from.x + 60, from.y + 20, { steps: 4 });
  await page.mouse.move(to.x + 60, to.y + 12, { steps: 12 });
  const response = saved(page);
  await page.mouse.up();
  await response;
  await expect(column(page, "Waiting").getByRole("button", { name: /Mend/ })).toBeVisible();
  await page.reload();
  await expect(column(page, "Waiting").getByRole("button", { name: /Mend/ })).toBeVisible();
  await expect(column(page, "In progress").getByRole("button", { name: /Mend/ })).toHaveCount(0);
});

test("cards move with the keyboard, and Escape puts them back", async ({ page }) => {
  await page.goto("/apps/groundcrew");
  const names = () => column(page, "To do").getByRole("listitem").locator("p:first-child").allTextContents();
  const [first, second, third] = await names();

  await page.getByRole("button", { name: new RegExp(first) }).focus();
  await page.keyboard.press("Space");
  await expect(page.getByText(`Picked up ${first}. It is in To do, position 1 of 3.`)).toBeAttached();
  await page.keyboard.press("ArrowDown");
  await expect.poll(names).toEqual([second, first, third]);
  const response = saved(page);
  await page.keyboard.press("Space");
  await response;
  await page.reload();
  await expect.poll(names).toEqual([second, first, third]);

  await page.getByRole("button", { name: new RegExp(first) }).focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowRight");
  await expect(column(page, "In progress").getByRole("button", { name: new RegExp(first) })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect.poll(names).toEqual([second, first, third]);
});

test("cards can be added, edited and deleted", async ({ page }) => {
  await page.goto("/apps/groundcrew");
  await column(page, "Waiting").getByRole("button", { name: "Add a card" }).click();
  await page.getByLabel("New card in Waiting").fill("Collect bamboo");
  await page.keyboard.press("Enter");
  const card = page.getByRole("button", { name: /Collect bamboo/ });
  await expect(card).toHaveCount(1);
  await page.reload();
  await card.focus();
  await page.keyboard.press("Enter");
  await page.getByLabel("Title").fill("Collect the bamboo spars");
  await page.getByRole("button", { name: "Save card" }).click();
  await expect(page.getByRole("button", { name: /Collect the bamboo spars/ })).toBeVisible();
  await page.getByRole("button", { name: /Collect the bamboo spars/ }).click();
  await page.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByRole("button", { name: /bamboo/ })).toHaveCount(0);
});

test("a move that fails to save goes back, and says so", async ({ page }) => {
  await page.goto("/apps/groundcrew");
  await page.route("**/apps/groundcrew", (route) => (route.request().method() === "POST" ? route.abort() : route.continue()));
  await page.getByRole("button", { name: /Mend the stall banner/ }).click();
  await page.getByLabel("Column").selectOption("done");
  await page.getByRole("button", { name: "Save card" }).click();
  await expect(page.getByText("That change wasn't saved")).toBeVisible();
  await expect(column(page, "In progress").getByRole("button", { name: /Mend/ })).toBeVisible();
});
