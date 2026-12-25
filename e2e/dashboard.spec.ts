import { expect, test } from "@playwright/test";

test("filters live in the URL and survive a reload", async ({ page }) => {
  await page.goto("/apps/windsock");
  await page.getByLabel("Channel").selectOption("stall");
  await expect(page).toHaveURL(/channel=stall/);
  await page.getByLabel("Period").selectOption("90d");
  await expect(page).toHaveURL(/range=90d/);
  await page.reload();
  await expect(page.getByLabel("Channel")).toHaveValue("stall");
  await expect(page.getByRole("row").nth(1)).toContainText("Beach stall");
});

test("orders sort and page", async ({ page }) => {
  await page.goto("/apps/windsock?range=90d");
  await page.getByRole("link", { name: "Total" }).click();
  await expect(page).toHaveURL(/sort=largest/);
  const totals = async () => (await page.locator("section").filter({ has: page.getByRole("heading", { name: "Orders" }) }).locator("tbody td:last-child").allTextContents()).map((t) => Number(t.replace(/[$,]/g, "")));
  await expect.poll(async () => { const t = await totals(); return t.every((v, i) => i === 0 || v <= t[i - 1]); }).toBe(true);
  await page.getByRole("link", { name: "Next" }).click();
  await expect(page.getByText(/^11 to 20 of/)).toBeVisible();
});

test("the analyst answers, charts the result and remembers the chat", async ({ page }) => {
  await page.goto("/apps/windsock");
  const panel = page.getByRole("region", { name: "Analyst" });
  await panel.getByRole("button", { name: "Which products sold best in the last 90 days?" }).click();
  await expect(panel.getByText("Units sold by product")).toBeVisible();
  await expect(panel.getByText(/came first with/)).toBeVisible();
  await panel.getByLabel("Your question").fill("and for stunt kites?");
  await panel.getByRole("button", { name: "Ask" }).click();
  await expect(panel.getByText("Units sold by product, Stunt")).toBeVisible();
  await page.reload();
  await expect(panel.getByText("Units sold by product, Stunt")).toBeVisible();
  await panel.getByRole("button", { name: "New chat" }).click();
  await expect(panel.getByText("Units sold by product, Stunt")).toHaveCount(0);
});

test("the chart can be read with the arrow keys", async ({ page }) => {
  await page.goto("/apps/windsock?range=7d");
  const chart = page.getByLabel(/Use the arrow keys/).first();
  await chart.focus();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await expect(chart.getByText("This period", { exact: true })).toBeVisible();
});
