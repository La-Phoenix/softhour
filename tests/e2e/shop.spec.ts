import { expect, test, type Page } from "@playwright/test";

const fill = async (p: Page, v: Record<string, string>) => { for (const [label, value] of Object.entries(v)) await p.getByLabel(label, { exact: false }).first().fill(value); };
const addTopToBag = async (p: Page) => {
  await p.goto("/product/blush-satin-pyjama-top");
  await p.getByRole("button", { name: "M", exact: true }).click();
  await p.getByTestId("add-to-bag").click();
};

test.describe("browsing", () => {
  test("home page has the brand, a working hero and featured products", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Soft Hour/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Good outfits");
    await expect(page.getByAltText(/Soft Hour: thrift sleepwear/)).toBeVisible();
    await expect(page.getByTestId("product-card").first()).toBeVisible();
  });
  test("shop lists products, filters by category and sorts by price", async ({ page }) => {
    await page.goto("/shop");
    await expect(page.getByTestId("product-card")).toHaveCount(3);
    await page.getByRole("link", { name: "Shorts", exact: true }).click();
    await expect(page.getByTestId("product-card")).toHaveCount(1);
    await expect(page.getByTestId("product-card")).toContainText("Booty Shorts");
    await page.goto("/shop?sort=low");
    await expect(page.getByTestId("product-card").first()).toContainText("Booty Shorts");
    await page.goto("/shop?cat=singlets");
    await expect(page.getByText("Nothing here yet")).toBeVisible();
  });
  test("search finds pieces, combines with filters, and explains an empty result", async ({ page }) => {
    await page.goto("/shop");
    await page.getByTestId("shop-search").fill("satin"); await page.getByTestId("shop-search").press("Enter");
    await expect(page).toHaveURL(/q=satin/);
    await expect(page.getByTestId("product-card")).toHaveCount(1); await expect(page.getByTestId("search-count")).toContainText("1 piece");
    await page.getByTestId("shop-search").fill("zzzz"); await page.getByTestId("shop-search").press("Enter");
    await expect(page.getByText(/couldn.t find anything/)).toBeVisible();
    await page.getByRole("link", { name: "See everything" }).click(); await expect(page).not.toHaveURL(/q=/);
    await expect(page.getByTestId("product-card").first()).toBeVisible();
  });
  test("sold-out and last-one states are clear and block buying", async ({ page }) => {
    await page.goto("/product/checkered-lounge-trousers");
    await expect(page.getByTestId("stock-note")).toContainText("Sold out");
    await expect(page.getByTestId("add-to-bag")).toBeDisabled();
    await page.goto("/product/booty-shorts");
    await expect(page.getByTestId("stock-note")).toContainText("Only one left");
  });
  test("unknown product shows the friendly 404", async ({ page }) => {
    await page.goto("/product/does-not-exist");
    await expect(page.getByText("We couldn't find that page")).toBeVisible();
  });
  test("no horizontal scrolling on any main page (mobile regression)", async ({ page }) => {
    for (const path of ["/", "/shop", "/product/blush-satin-pyjama-top", "/track", "/policies"]) {
      await page.goto(path); await page.waitForLoadState("networkidle");
      // What matters to a shopper: the page must not be draggable sideways.
      const moved = await page.evaluate(() => { window.scrollTo(200, 0); return window.scrollX; });
      expect(moved, `${path} scrolls sideways by ${moved}px`).toBe(0);
    }
  });
});

test.describe("bag", () => {
  test("choosing a size is required before adding", async ({ page }) => {
    await page.goto("/product/blush-satin-pyjama-top");
    await page.getByTestId("add-to-bag").click();
    await expect(page.getByText("Please choose a size").first()).toBeVisible();
    await expect(page.getByTestId("bag-count")).toHaveCount(0);
  });
  test("adds, changes quantity, removes, and survives a reload", async ({ page }) => {
    await addTopToBag(page);
    await expect(page.getByTestId("cart-drawer")).toBeVisible();
    await expect(page.getByTestId("cart-subtotal")).toHaveText("₦14,500");
    await page.getByRole("button", { name: /Increase Blush/ }).click();
    await expect(page.getByTestId("cart-subtotal")).toHaveText("₦29,000");
    await page.reload();
    await page.getByRole("button", { name: /Open bag/ }).first().click();
    await expect(page.getByTestId("cart-line")).toHaveCount(1);
    await expect(page.getByTestId("cart-subtotal")).toHaveText("₦29,000");
    await page.getByRole("button", { name: "Remove" }).click();
    await expect(page.getByText("Your bag is empty")).toBeVisible();
  });
  test("cannot add more than the stock", async ({ page }) => {
    await page.goto("/product/booty-shorts");
    await page.getByRole("button", { name: "M", exact: true }).click();
    await page.getByTestId("add-to-bag").click();
    await expect(page.getByRole("button", { name: /Increase Booty/ })).toBeDisabled();
  });
  test("the bag closes with Escape", async ({ page }) => {
    await addTopToBag(page); await page.keyboard.press("Escape");
    await expect(page.getByTestId("cart-drawer")).toBeHidden();
  });
});

test.describe("theme", () => {
  test("defaults to light, switches to dark and remembers it", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await page.getByRole("button", { name: /^Theme: light/ }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  });
});

test.describe("checkout and payment (demo Paystack page)", () => {
  test("checkout validates, then a full purchase ends on a confirmed order that can be tracked", async ({ page }) => {
    await addTopToBag(page);
    await page.getByRole("link", { name: "Checkout" }).click();
    await expect(page).toHaveURL(/\/checkout/);
    await expect(page.getByTestId("sum-delivery")).toHaveText("₦2,000");
    await page.getByTestId("pay-button").click();
    await expect(page.getByText("Please enter your name.")).toBeVisible();
    await expect(page.getByText("Enter a Nigerian number")).toBeVisible();
    await expect(page.getByText("Enter a valid email")).toBeVisible();
    await expect(page.getByText("Add your full delivery address.")).toBeVisible();
    await fill(page, { "Full name": "Amaka Obi", "Phone": "0803 111 2222", "Email": "amaka@example.com", "Delivery address": "12 Station Road, Sagamu" });
    await page.getByRole("button", { name: /Lagos/ }).click();
    await expect(page.getByTestId("sum-total")).toHaveText("₦17,500");
    await page.getByTestId("pay-button").click();
    await page.waitForURL(/\/pay\/mock/);
    await page.getByTestId("mock-pay").click();
    await page.waitForURL(/\/order\/SH-\d+/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("on its way");
    await expect(page.getByTestId("order-total")).toHaveText("₦17,500");
    const receipt = page.getByTestId("receipt");
    await expect(receipt).toContainText("Receipt"); await expect(receipt).toContainText("Amaka"); await expect(receipt).toContainText("Blush Satin Pyjama Top"); await expect(receipt).toContainText("Total paid"); await expect(receipt).toContainText("₦17,500");
    await expect(page.getByTestId("print-receipt")).toBeVisible();
    await receipt.scrollIntoViewIfNeeded(); await page.screenshot({ path: "test-results/receipt-" + test.info().project.name + ".png", fullPage: true });
    const no = page.url().match(/\/order\/(SH-\d+)/)![1];
    await expect(page.getByTestId("bag-count")).toHaveCount(0); // bag cleared after payment
    await page.goto("/track");
    await fill(page, { "Order number": no, "Phone used": "08031112222" });
    await page.getByRole("button", { name: "Track order" }).click();
    await expect(page.getByTestId("track-result")).toContainText("1 × Blush Satin Pyjama Top");
    await fill(page, { "Order number": no, "Phone used": "08039999999" }); // React resets the form after each submit
    await page.getByRole("button", { name: "Track order" }).click();
    await expect(page.getByTestId("track-error")).toContainText("couldn't find an order");
  });
  test("pickup is free and needs no address", async ({ page }) => {
    await addTopToBag(page);
    await page.getByRole("link", { name: "Checkout" }).click();
    await page.getByRole("button", { name: /Pickup/ }).click();
    await expect(page.getByTestId("sum-delivery")).toHaveText("Free pickup");
    await expect(page.getByTestId("sum-total")).toHaveText("₦14,500");
    await fill(page, { "Full name": "Tolu B", "Phone": "0812 700 3391", "Email": "tolu@example.com" });
    await page.getByTestId("pay-button").click();
    await page.waitForURL(/\/pay\/mock/);
  });
  test("a failed payment can be retried", async ({ page }) => {
    await page.goto("/product/blush-satin-pyjama-top"); await page.getByRole("button", { name: "L", exact: true }).click(); await page.getByTestId("add-to-bag").click();
    await page.getByRole("link", { name: "Checkout" }).click();
    await fill(page, { "Full name": "Ngozi E", "Phone": "0905 220 1180", "Email": "ngozi@example.com", "Delivery address": "4 Ikorodu Road, Lagos" });
    await page.getByTestId("pay-button").click(); await page.waitForURL(/\/pay\/mock/);
    await page.getByTestId("mock-fail").click(); await page.waitForURL(/\/order\//);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("didn't go through");
    await page.getByRole("button", { name: "Try payment again" }).click();
    await page.waitForURL(/\/pay\/mock/); await page.getByTestId("mock-pay").click(); await page.waitForURL(/\/order\//);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("on its way");
  });
  test("an order page can't be opened without its private link", async ({ page }) => {
    const r = await page.goto("/order/SH-1001"); expect(r?.status()).toBe(404);
    const r2 = await page.goto("/order/SH-1001?k=wrong"); expect(r2?.status()).toBe(404);
  });
  test("checkout with an empty bag explains itself", async ({ page }) => {
    await page.goto("/checkout"); await expect(page.getByTestId("empty-checkout")).toBeVisible();
  });
});
