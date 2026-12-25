import { expect, test } from "@playwright/test";

test("an order travels from the store to the dashboard to the board and back", async ({ page }) => {
  await page.goto("/apps/updraft/kestrel");
  await expect(page.getByText("5 in stock")).toBeVisible();
  await page.getByRole("button", { name: "Add to cart" }).click();
  await page.getByRole("link", { name: "Go to the cart" }).click();

  await page.getByRole("button", { name: "One more Kestrel" }).click();
  await expect(page.getByLabel("Quantity 2")).toBeVisible();
  await page.getByLabel("Ship to").selectOption("canada");
  await page.getByRole("button", { name: "Place test order" }).click();
  await expect(page.getByRole("heading", { name: "Order placed" })).toBeVisible();

  await page.getByRole("link", { name: "Find it in Windsock" }).click();
  const mine = page.getByRole("row").filter({ hasText: "Yours" });
  await expect(mine).toContainText("Canada");
  await expect(mine).toContainText("$76");

  await page.getByRole("link", { name: "Groundcrew" }).click();
  await page.getByRole("button", { name: /Restock Kestrel/ }).click();
  await page.getByLabel("Column").selectOption("done");
  await page.getByRole("button", { name: "Save card" }).click();
  await expect(page.getByRole("status").filter({ hasText: "12 × Kestrel are back on sale" })).toBeVisible();

  await page.goto("/apps/updraft/kestrel");
  await expect(page.getByText("15 in stock")).toBeVisible();
});

test("the home page follows an order through all three apps", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("5 in stock")).toBeVisible();
  await page.getByRole("button", { name: "Place a test order" }).click();
  await expect(page.getByText("4 in stock")).toBeVisible();
  await expect(page.getByText("Kestrel fell to 4, so Groundcrew got a restock card")).toBeVisible();
  await page.getByRole("button", { name: "Finish the restock card" }).click();
  await expect(page.getByText("16 in stock")).toBeVisible();
});

test("asking for more than is in stock is explained, and the cart survives", async ({ page, context }) => {
  await page.goto("/apps/updraft/razorbill");
  await page.getByRole("button", { name: "Add to cart" }).click();
  await page.getByRole("link", { name: "Go to the cart" }).click();
  for (const n of [2, 3, 4]) {
    await page.getByRole("button", { name: "One more Razorbill" }).click();
    await expect(page.getByLabel(`Quantity ${n}`)).toBeVisible();
  }
  await expect(page.getByRole("button", { name: "One more Razorbill" })).toBeDisabled();

  // 5th one from another tab
  const other = await context.newPage();
  await other.goto("/apps/updraft/razorbill");
  await other.getByRole("button", { name: "Add to cart" }).click();
  await expect(other.getByText("Added.")).toBeVisible();

  await page.getByRole("button", { name: "Place test order" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "only 4 of Razorbill left" })).toBeVisible();
});

test("the wind slider sorts kites into flying and grounded", async ({ page }) => {
  await page.goto("/apps/updraft");
  const grounded = page.locator("section").filter({ has: page.getByRole("heading", { name: "Not today" }) });
  await expect(grounded.getByRole("link", { name: /Crate/ })).toBeVisible();
  await page.getByLabel("Wind speed").fill("24");
  await expect(page.getByRole("heading", { name: "Good in 24 mph" })).toBeVisible();
  await expect(grounded.getByRole("link", { name: /Crate/ })).toHaveCount(0);
  await expect(grounded.getByRole("link", { name: /Heron/ })).toContainText("too windy");
  await page.getByLabel("Search the shop").fill("zzz");
  await expect(page.getByText("Nothing matches")).toBeVisible();
});
