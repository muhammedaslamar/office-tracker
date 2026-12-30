import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, logIn, test } from "./app";

const OPEN = ["/login", "/sign-up", "/forgot-password"];
const USER = ["/", "/calendar", "/reports", "/settings"];
const ADMIN = ["/admin", "/admin/attendance", "/admin/summary", "/admin/users"];
const WIDTHS = [320, 390, 768, 1024, 1440];

const isPhone = (page: Page) => (page.viewportSize()?.width ?? 0) < 700;

async function check(page: Page, name: string) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
    /* On a phone the bar at the bottom covers a button until someone scrolls. checkTouch does scroll. */
    .disableRules(isPhone(page) ? ["target-size"] : [])
    .analyze();
  const problems = violations.map(({ id, nodes }) => `${id}: ${nodes[0].html.slice(0, 160)}`);
  expect.soft(problems, name).toEqual([]);
}

/** No page may scroll sideways, on a small phone, a tablet or a computer. */
async function checkWidths(page: Page, name: string) {
  const size = page.viewportSize()!;
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: size.height });
    const extra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect.soft(extra, `${name} at ${width} pixels`).toBeLessThanOrEqual(0);
  }
  await page.setViewportSize(size);
}

/** A finger needs room: 44 pixels high, with the space that belongs to the button. */
async function checkTouch(page: Page, name: string) {
  if (page.viewportSize()!.width >= 1024) return;
  const small = await page
    .locator("button:visible, a:visible, input:visible, select:visible")
    .evaluateAll((all) =>
      all
        .filter((element) => {
          const owner = element.closest("label, .field, .check, tr.is-link") ?? element;
          owner.scrollIntoView({ block: "center" });
          const box = owner.getBoundingClientRect();
          if (!box.height || element.closest(".sr-only")) return false;
          const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];
          const isHit = (offset: number) =>
            owner.contains(document.elementFromPoint(x, y + offset));
          return box.height < 43.9 || !isHit(-21) || !isHit(21);
        })
        .map((element) => element.outerHTML.slice(0, 120)),
    );
  expect.soft(small, `small buttons on ${name}`).toEqual([]);
}

async function checkAll(page: Page, name: string) {
  await check(page, name);
  await checkTouch(page, name);
  if (isPhone(page)) {
    const phone = page.viewportSize()!;
    await page.setViewportSize({ width: 768, height: 1024 });
    await checkTouch(page, `${name} on a tablet`);
    await page.setViewportSize(phone);
  }
  await checkWidths(page, name);
}

test("pages before the login", async ({ page }) => {
  for (const address of OPEN) {
    await page.goto(address);
    await checkAll(page, address);
  }
});

test("pages and sheets of the user app", async ({ page }) => {
  test.slow();
  await logIn(page, "owen.hart");
  await expect(page).toHaveURL("/");
  for (const address of USER) {
    await page.goto(address);
    await checkAll(page, address);
  }
  const sheets: [address: string, button: RegExp][] = [
    ["/", /^Mark (a )?leave/],
    ["/settings", /^Shift/],
    ["/settings", /^Monthly late limit/],
    ["/settings", /^Add a date/],
    ["/settings", /^Change password/],
  ];
  for (const [address, button] of sheets) {
    await page.goto(address);
    await page.getByRole("button", { name: button }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await check(page, `the sheet of ${button}`);
  }
});

test("pages of the admin area", async ({ page }) => {
  test.slow();
  await logIn(page, "sample.admin");
  await expect(page).toHaveURL("/");
  for (const address of ADMIN) {
    await page.goto(address);
    await checkAll(page, address);
  }
  await page.goto("/admin");
  await page.getByRole("button", { name: /^Nila Varma/ }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await check(page, "the panel of one person");
  await page.getByRole("dialog").getByRole("button", { name: "Open full record" }).click();
  await expect(page.getByRole("heading", { name: "Day by day" })).toBeVisible();
  await checkAll(page, "one person");
});

test("a punch with only the keyboard", async ({ page }) => {
  test.skip(isPhone(page), "Phones have no Tab key.");
  await logIn(page, "joss.linden");
  await expect(page).toHaveURL("/");
  const punch = page.getByRole("button", { name: "Punch in", exact: true });
  for (let count = 0; count < 20; count += 1) {
    await page.keyboard.press("Tab");
    if (await punch.evaluate((button) => button === document.activeElement)) break;
  }
  await expect(punch).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator(".toast")).toContainText("Punched in at");
  await page.keyboard.press("Control+z");
  await expect(punch).toBeVisible();
});
