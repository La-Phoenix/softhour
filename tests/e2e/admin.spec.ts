import path from "node:path";
import { expect, test, type Page } from "@playwright/test";

const login = async (p: Page, pw = "softhour-dev") => { await p.goto("/admin/login"); await p.getByLabel("Password").fill(pw); await p.getByRole("button", { name: "Sign in" }).click(); };
const photo = path.join(process.cwd(), "public/brand/top.jpg");

async function fill(page: Page, fields: Record<string, string>) {
  for (const [label, value] of Object.entries(fields)) await page.getByLabel(label).fill(value);
}

test.describe("admin access", () => {
  test("admin pages and APIs are closed to visitors", async ({ page, request }) => {
    await page.goto("/admin"); await expect(page).toHaveURL(/\/admin\/login/);
    await page.goto("/admin/orders"); await expect(page).toHaveURL(/\/admin\/login/);
    expect((await request.get("/api/admin/sign?kind=image")).status()).toBe(401);
    expect((await request.post("/api/admin/upload", { multipart: { file: { name: "a.png", mimeType: "image/png", buffer: Buffer.from("x") } } })).status()).toBe(401);
  });
  test("wrong password is rejected, right one signs in, sign out works", async ({ page }) => {
    await login(page, "nope-nope-nope"); await expect(page.locator("#pw-err")).toContainText("isn't right");
    await login(page); await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole("heading", { name: "Today at Soft Hour" })).toBeVisible();
    await page.getByRole("button", { name: "Sign out" }).click(); await expect(page).toHaveURL(/\/admin\/login/);
    await page.goto("/admin/products"); await expect(page).toHaveURL(/\/admin\/login/);
  });
});

test.describe("running the shop", () => {
  test.beforeEach(async ({ page }) => { await login(page); await page.waitForURL(/\/admin$/); });

  test("a product needs a photo to be published, video is optional", async ({ page }) => {
    await page.goto("/admin/products/new");
    await page.getByLabel("Product name").fill("Pink Lounge Singlet");
    await page.getByLabel("Price (₦)").fill("5500");
    await page.getByTestId("publish").click();
    await expect(page.getByTestId("photo-error")).toContainText("Add at least one photo");
    await page.getByTestId("photo-input").setInputFiles(photo);
    await expect(page.getByTestId("photo-list").getByRole("img")).toHaveCount(1);
    await page.getByTestId("publish").click();
    await expect(page).toHaveURL(/\/admin\/products/); await expect(page.getByText("Product published.")).toBeVisible();
    await page.goto("/shop"); await expect(page.getByTestId("product-card").filter({ hasText: "Pink Lounge Singlet" })).toBeVisible();
    await page.goto("/product/pink-lounge-singlet"); await expect(page.getByTestId("price")).toHaveText("₦5,500");
    await expect(page.getByText("Watch video")).toHaveCount(0);
  });
  test("a draft with no photo saves but stays hidden from customers", async ({ page }) => {
    await page.goto("/admin/products/new");
    await page.getByLabel("Product name").fill("Secret Draft Set"); await page.getByLabel("Price (₦)").fill("9000");
    await page.getByTestId("save-draft").click(); await expect(page.getByText("Saved as draft.")).toBeVisible();
    await page.goto("/shop"); await expect(page.getByText("Secret Draft Set")).toHaveCount(0);
    expect((await page.request.get("/product/secret-draft-set")).status()).toBe(404);
  });
  test("a video can be added and customers can watch it", async ({ page }) => {
    await page.goto("/admin/products/new");
    await page.getByLabel("Product name").fill("Video Test Top"); await page.getByLabel("Price (₦)").fill("8000");
    await page.getByTestId("photo-input").setInputFiles(photo);
    await expect(page.getByTestId("photo-list").getByRole("img")).toHaveCount(1);
    await page.getByTestId("video-input").setInputFiles({ name: "fit.mp4", mimeType: "video/mp4", buffer: Buffer.from("00000020667479706d703432", "hex") });
    await expect(page.getByText("✓ Video added")).toBeVisible();
    await page.getByTestId("publish").click(); await expect(page.getByText("Product published.")).toBeVisible();
    await page.goto("/product/video-test-top"); await expect(page.getByRole("button", { name: "Watch video" })).toBeVisible();
  });
  test("the upload rejects files that aren't photos or videos", async ({ page }) => {
    await page.goto("/admin/products/new");
    await page.getByTestId("photo-input").setInputFiles({ name: "notes.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF") });
    await expect(page.locator("p.err")).toContainText("isn't a photo");
  });
  test("editing price updates the shop; unpublishing hides the product", async ({ page }) => {
    await page.goto("/admin/products");
    await page.getByTestId("product-row").filter({ hasText: "Booty Shorts" }).getByRole("link", { name: "Edit" }).click();
    await page.getByLabel("Price (₦)").fill("8000"); await page.getByTestId("publish").click(); await expect(page.getByText("Product published.")).toBeVisible();
    await page.goto("/product/booty-shorts"); await expect(page.getByTestId("price")).toHaveText("₦8,000");
    await page.goto("/admin/products");
    await page.getByTestId("product-row").filter({ hasText: "Booty Shorts" }).getByRole("button", { name: /Unpublish/ }).click();
    expect((await page.request.get("/product/booty-shorts")).status()).toBe(404);
    await page.getByTestId("product-row").filter({ hasText: "Booty Shorts" }).getByRole("button", { name: /Publish/ }).click();
    expect((await page.request.get("/product/booty-shorts")).status()).toBe(200);
  });
  test("delivery fees are editable and flow into checkout", async ({ page }) => {
    await page.goto("/admin/delivery");
    const row = page.getByTestId("zone-row").filter({ has: page.locator('input[value="Lagos"]') });
    await row.getByLabel("Fee (₦)").fill("3500"); await row.getByRole("button", { name: "Save" }).click(); await expect(page.getByText("Saved.")).toBeVisible();
    await page.goto("/product/blush-satin-pyjama-top"); await page.getByRole("button", { name: "M", exact: true }).click(); await page.getByTestId("add-to-bag").click();
    await page.getByRole("link", { name: "Checkout" }).click(); await page.getByRole("button", { name: /Lagos/ }).click();
    await expect(page.getByTestId("sum-delivery")).toHaveText("₦3,500");
  });
  test("an order moves through packed, out for delivery and delivered", async ({ page, browser }) => {
    const shopper = await (await browser.newContext()).newPage();
    await shopper.goto("/product/blush-satin-pyjama-top"); await shopper.getByRole("button", { name: "S", exact: true }).click(); await shopper.getByTestId("add-to-bag").click();
    await shopper.getByRole("link", { name: "Checkout" }).click();
    await fill(shopper, { "Full name": "Fatima S", "Phone": "0701 884 2210", "Email": "fatima@example.com", "Delivery address": "22 Allen Avenue, Ikeja" });
    await shopper.getByTestId("pay-button").click(); await shopper.waitForURL(/\/pay\/mock/); await shopper.getByTestId("mock-pay").click(); await shopper.waitForURL(/\/order\//);
    await page.goto("/admin/orders"); await page.getByTestId("order-row").filter({ hasText: "Fatima S" }).first().click();
    for (const step of ["Mark as packed", "Send out for delivery", "Mark as delivered"]) await page.getByRole("button", { name: step }).click();
    await expect(page.getByTestId("advance")).toHaveCount(0);
    await shopper.reload(); await expect(shopper.getByRole("listitem").filter({ hasText: "Delivered" })).toHaveAttribute("aria-current", "step");
  });
  test("the order panel covers the whole screen and the All count matches the list", async ({ page }) => {
    await page.goto("/admin/orders");
    const rows = await page.getByTestId("order-row").count();
    await expect(page.getByRole("link", { name: /^All · / })).toHaveText(`All · ${rows}`);
    await page.getByTestId("order-row").first().click();
    const box = await page.locator(".panel").boundingBox(); const vp = page.viewportSize()!;
    expect(box!.height).toBeGreaterThanOrEqual(vp.height - 1); expect(box!.width).toBeGreaterThanOrEqual(vp.width - 1);
  });
});
