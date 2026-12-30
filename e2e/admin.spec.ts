import type { Page } from "@playwright/test";
import { expect, join, logIn, test } from "./app";

const isPhone = (page: Page) => (page.viewportSize()?.width ?? 0) < 700;
const row = (page: Page, name: string) => page.locator("tbody tr").filter({ hasText: name });

async function openAdmin(page: Page, address = "/admin") {
  await logIn(page, "sample.admin");
  await expect(page).toHaveURL("/");
  await page.goto(address);
}

test("an admin has own attendance and the admin panel", async ({ page }) => {
  await logIn(page, "sample.admin");
  await expect(page.getByRole("region", { name: "Today" })).toBeVisible();
  if (isPhone(page)) await page.getByRole("link", { name: "Settings" }).click();
  await page.getByRole("link", { name: /^Admin panel/ }).click();
  await expect(page).toHaveURL("/admin");
  await page.getByRole("link", { name: "My attendance" }).click();
  await expect(page).toHaveURL("/");
});

test("a normal user reaches no admin page and no admin file", async ({ page, errors }) => {
  await logIn(page, "nila.varma");
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("link", { name: "Admin panel" })).toHaveCount(0);
  const pages = ["", "/attendance", "/summary", "/users", "/users/some-id"];
  for (const address of pages) {
    await page.goto(`/admin${address}`);
    await expect(page).toHaveURL("/");
  }
  const file = await page.request.post("/admin/excel", {
    data: { report: "summary", month: "2026-06", query: "" },
    maxRedirects: 0,
  });
  expect(file.status()).toBeGreaterThanOrEqual(300);
  expect(file.headers()["content-disposition"]).toBeUndefined();
  errors.length = 0;
});

test("a copied admin request does nothing for other people", async ({ page, browser }) => {
  const name = `Copy Test ${crypto.randomUUID().slice(0, 8)}`;
  const { username } = await join(page, name);
  const boss = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": "10.9.9.9" } });
  const admin = await boss.newPage();
  await openAdmin(admin, "/admin/users");
  const choose = async (item: string) => {
    await admin.getByRole("button", { name: `More for ${name}` }).click();
    await admin.getByRole("menuitem", { name: item }).click();
  };
  const sent = admin.waitForRequest((request) => "next-action" in request.headers());
  await choose("Disable");
  const request = await sent;
  const status = row(admin, name).locator(".cell-status");
  await expect(status).toHaveText("Disabled");
  await choose("Enable");
  await expect(status).toHaveText("Active");

  const { "next-action": action, "content-type": type } = request.headers();
  const copy = {
    data: request.postData() ?? "",
    headers: { "next-action": action, "content-type": type, origin: new URL(request.url()).origin },
    maxRedirects: 0,
  };
  const visitor = await browser.newContext();
  await logIn(page, username);
  await expect(page).toHaveURL("/");
  for (const person of [page.context(), visitor])
    expect((await person.request.post(request.url(), copy)).status()).toBeLessThan(500);
  await admin.reload();
  await expect(status).toHaveText("Active");

  /* The same request with the login of the admin still works, so the copy itself is right. */
  await boss.request.post(request.url(), copy);
  await admin.reload();
  await expect(status).toHaveText("Disabled");
  await boss.close();
  await visitor.close();
});

test("today: who is in, filters, and one person", async ({ page }) => {
  await openAdmin(page);
  await expect(page.getByText(/not in yet, shift began 9:30 am/).first()).toBeVisible();
  await page.getByLabel("Find a person").fill("nila");
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await row(page, "Nila Varma").click();
  const panel = page.getByRole("dialog");
  await expect(panel.getByRole("heading", { name: "Nila Varma" })).toBeVisible();
  await expect(panel.getByText("62 min")).toBeVisible();
  await panel.getByRole("button", { name: "Open full record" }).click();
  await expect(page).toHaveURL(/\/admin\/users\/.+/);
  await expect(page.getByRole("heading", { name: "Nila Varma" })).toBeVisible();
  await page.getByLabel("Period").selectOption("2026-05");
  await expect(page.getByText("Half-day salary cut: Thu 14 May")).toBeVisible();
  await expect(page).toHaveURL(/month=2026-05/);
  await page.reload();
  await expect(page.getByText("Half-day salary cut: Thu 14 May")).toBeVisible();
});

test("attendance: search, pages, custom dates, another month, Excel", async ({ page }) => {
  await openAdmin(page, "/admin/attendance");
  await expect(page.locator("tbody tr")).toHaveCount(25);
  await page.getByRole("button", { name: "Next page" }).click();
  await expect(page.getByText(/^26 to 50 of/)).toBeVisible();

  await page.getByLabel("Name or date").fill("nila 12");
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await expect(row(page, "Nila Varma")).toContainText("25 min");

  /* Only May has a 29th that has happened. */
  await page.getByLabel("Name or date").fill("nila 29");
  await expect(page.getByText("No records in June 2026")).toBeVisible();
  await page.getByRole("button", { name: "Show May 2026" }).click();
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page.getByLabel("Name or date")).toBeFocused();

  await page.getByLabel("Period").selectOption("custom");
  await page.getByLabel("From", { exact: true }).fill("2026-06-01");
  await page.getByLabel("To", { exact: true }).fill("2026-05-05");
  await expect(page.getByText("Must be on or after 1 June")).toBeVisible();
  await expect(page.getByRole("button", { name: "Download Excel" })).toBeDisabled();
  await page.getByLabel("To", { exact: true }).fill("2026-06-05");
  await expect(page).toHaveURL(/from=2026-06-01&to=2026-06-05/);
  await page.getByLabel("Name or date").fill("owen");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download Excel" }).click();
  expect((await download).suggestedFilename()).toBe("attendance-1-june-to-5-june-2026-search.xlsx");
});

test("a period stays with its own link", async ({ page }) => {
  /* Next.js keeps the hidden page in the document, so the fields are found by their id. */
  await openAdmin(page, "/admin/attendance");
  const open = async (name: string) => {
    await page.getByLabel("Name or date").fill(name);
    await row(page, name).first().getByRole("link").click();
    await expect(page.getByRole("heading", { name })).toBeVisible();
  };
  const menu = () =>
    page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name: "Attendance" })
      .click();

  await page.getByLabel("Period").selectOption("custom");
  await page.getByLabel("From", { exact: true }).fill("2026-05-04");
  await page.getByLabel("To", { exact: true }).fill("2026-05-08");
  await expect(page.getByText(/records, 4 May to 8 May 2026/)).toBeVisible();
  await open("Nila Varma");
  await expect(page.locator("#user-from")).toHaveValue("2026-05-04");

  await menu();
  await expect(page.getByText(/records?, June 2026/)).toBeVisible();
  await expect(page.locator("#attendance-month")).toHaveValue("2026-06");
  await open("Nila Varma");
  await expect(page.locator("#user-month")).toHaveValue("2026-06");
  await expect(page.getByText("62 min", { exact: true }).first()).toBeVisible();
});

test("one wrong date is explained while the other one changes", async ({ page }) => {
  await openAdmin(page, "/admin/attendance?from=2026-06-01&to=2026-06-17");
  await page.getByLabel("From", { exact: true }).fill("2020-01-01");
  await page.getByLabel("To", { exact: true }).fill("2026-06-12");
  await expect(page.getByText("Use 1 May to 17 June")).toBeVisible();
  await expect(page.getByRole("button", { name: "Download Excel" })).toBeDisabled();

  /* The link of this page starts again, without the wrong date. */
  const menu = page.getByRole("navigation", { name: "Main" });
  await menu.getByRole("link", { name: "Attendance" }).click();
  await expect(page.locator("#attendance-month")).toHaveValue("2026-06");
  await page.locator("#attendance-month").selectOption("custom");
  await page.locator("#attendance-from").fill("2020-01-01");
  await expect(page.getByText("Use 1 May to 17 June")).toBeVisible();
  await menu.getByRole("link", { name: "Attendance" }).click();
  await expect(page.locator("#attendance-month")).toHaveValue("2026-06");
  await expect(page.getByRole("button", { name: "Download Excel" })).toBeEnabled();
});

test("Back and Forward work after the full record", async ({ page }) => {
  await openAdmin(page);
  await row(page, "Nila Varma").getByRole("button", { name: "Nila Varma", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Open full record" }).click();
  await expect(page).toHaveURL(/\/admin\/users\/.+/);
  const record = page.url();
  await page.goBack();
  await expect(page.getByRole("heading", { name: "Today", exact: true })).toBeVisible();
  await expect(page.getByRole("dialog")).toBeHidden();
  await page.goForward();
  await expect(page).toHaveURL(record);
  await expect(page.getByRole("heading", { name: "Nila Varma" })).toBeVisible();
});

test("summary: totals, sorting and another month", async ({ page }) => {
  await openAdmin(page, "/admin/summary");
  await page.getByLabel("Period").selectOption("2026-05");
  await expect(page).toHaveURL(/month=2026-05/);
  await page.getByLabel("Find a person").fill("nila");
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await expect(page.getByRole("list", { name: "Totals" })).toContainText("95 late minutes used");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download Excel" }).click();
  expect((await download).suggestedFilename()).toBe("summary-may-2026-search.xlsx");
});

test("accounts: reset, disable, undo and delete", async ({ page, browser }) => {
  const name = `Test Person ${Date.now().toString(36)}`;
  const { username } = await join(page, name);
  const other = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": "10.8.8.8" } });
  const admin = await other.newPage();
  await openAdmin(admin, "/admin/users");
  const person = row(admin, name);
  const menu = async (item: string) => {
    await person.getByRole("button", { name: `More for ${name}` }).click();
    await admin.getByRole("menuitem", { name: item }).click();
  };
  const dialog = admin.getByRole("dialog");

  await menu("Reset password");
  /* A slow answer: closing the dialog now would lose the new password. */
  await admin.route("**/admin/users", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 600));
    await route.continue();
  });
  await dialog.getByRole("button", { name: "Create password" }).click();
  await admin.keyboard.press("Escape");
  await expect(dialog.getByRole("button", { name: "Cancel" })).toBeDisabled();
  await expect(dialog.locator("code")).toBeVisible();
  await admin.unroute("**/admin/users");
  const password = (await dialog.locator("code").textContent()) ?? "";
  await admin.keyboard.press("Escape");
  await expect(dialog.locator("code")).toBeVisible();
  await dialog.getByRole("button", { name: "Done" }).click();

  /* The person is logged out, and must choose a new password with the temporary one. */
  await logIn(page, username, password);
  await expect(page).toHaveURL("/new-password");
  await page.goto("/calendar");
  await expect(page).toHaveURL("/new-password");
  await page.getByLabel("New password", { exact: true }).fill("my-own-password");
  await page.getByRole("button", { name: "Save and continue" }).click();
  await expect(page.getByRole("heading", { name: "Save your recovery code" })).toBeVisible();
  await page.getByLabel("I have saved this code").check();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page).toHaveURL("/");

  await menu("Disable");
  await expect(admin.getByText(`${name} is disabled and cannot log in`).first()).toBeVisible();
  await page.reload();
  await expect(page).toHaveURL("/login");
  await admin.getByRole("button", { name: "Undo" }).click();
  await expect(admin.getByText(`${name} can log in again`).first()).toBeVisible();
  await logIn(page, username, "my-own-password");
  await expect(page).toHaveURL("/");

  await menu("Delete");
  const remove = dialog.getByRole("button", { name: "Delete user" });
  await expect(remove).toBeDisabled();
  await dialog.getByLabel(/^Type/).fill(username);
  await remove.click();
  await expect(admin.getByText(`${name} was deleted`).first()).toBeVisible();
  await expect(person).toHaveCount(0);
  await page.reload();
  await expect(page).toHaveURL("/login");
  await other.close();
});

test("an admin account is protected in the list", async ({ page }) => {
  await openAdmin(page, "/admin/users");
  await page.getByRole("button", { name: "More for Sample Admin" }).click();
  await expect(page.getByRole("menuitem")).toHaveCount(1);
});

test("menus and reports work on a phone with iOS 16.4", async ({ page }) => {
  /* Chrome plays the older browser: it forgets popovers and Map.groupBy, in the scripts and in the styles. */
  await page.addInitScript(() => {
    Reflect.deleteProperty(HTMLElement.prototype, "showPopover");
    Reflect.deleteProperty(HTMLElement.prototype, "hidePopover");
    Reflect.deleteProperty(Map, "groupBy");
  });
  await page.route("**/*.css", async (route) => {
    const response = await route.fetch();
    const styles = (await response.text()).replace(
      /@supports not selector\(:popover-open\)/,
      "@media all",
    );
    await route.fulfill({ response, body: `${styles}.menu[data-open]{display:block}` });
  });
  await openAdmin(page, "/admin/users");
  const more = row(page, "Theo Vance").getByRole("button", { name: "More for Theo Vance" });
  const reset = page.getByRole("menuitem", { name: "Reset password" });
  await expect(reset).toBeHidden();
  await more.click();
  await expect(reset).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(reset).toBeHidden();
  await expect(more).toBeFocused();
  await more.click();
  await expect(reset).toBeVisible();
  await more.click();
  await expect(reset).toBeHidden();
  await more.click();
  await page.getByRole("heading", { name: "Users", exact: true }).click();
  await expect(reset).toBeHidden();
  await more.click();
  await reset.click();
  await expect(page.getByRole("dialog", { name: "Reset password for Theo Vance" })).toBeVisible();

  await page.goto("/reports");
  await expect(page.getByRole("heading", { name: "Reports", exact: true })).toBeVisible();
  await expect(page.getByText("1 June to 7 June").filter({ visible: true }).first()).toBeVisible();
});
