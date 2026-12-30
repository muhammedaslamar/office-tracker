import { readFile } from "node:fs/promises";
import type { Page } from "@playwright/test";
import { expect, join, logIn, test } from "./app";

const toast = (page: Page, text: string | RegExp) => page.locator(".toast").getByText(text);
/** Phones have a sheet for one day, and computers a panel in the calendar. */
const isPhone = (page: Page) => (page.viewportSize()?.width ?? 0) < 1024;
const openTab = async (page: Page, name: string) => {
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name }).click();
  await expect(page.getByRole("navigation").getByRole("link", { name })).toHaveAttribute(
    "aria-current",
    "page",
  );
};

test("punch in, undo, punch in again and correct the time", async ({ page }) => {
  await join(page);
  const today = page.getByRole("region", { name: "Today" });
  await expect(today.getByRole("heading", { name: "Not punched in" })).toBeVisible();
  await today.getByRole("button", { name: "Punch in", exact: true }).click();
  await expect(toast(page, /^Punched in at 9:4\d am/)).toBeVisible();
  await expect(today.getByText(/^1\d min late$/)).toBeVisible();

  await page.getByRole("button", { name: "Undo" }).click();
  await expect(today.getByRole("heading", { name: "Not punched in" })).toBeVisible();
  await page.reload();
  await expect(today.getByRole("heading", { name: "Not punched in" })).toBeVisible();

  await today.getByRole("button", { name: "Punch in", exact: true }).click();
  await expect(toast(page, /^Punched in/)).toBeVisible();
  await today.locator("[data-time=in]").click();
  const sheet = page.getByRole("dialog");
  await expect(sheet.getByLabel("Punch in")).toBeFocused();
  await sheet.getByLabel("Punch in").fill("09:35");
  await expect(sheet.getByText("5 min late").first()).toBeVisible();
  await sheet.getByRole("button", { name: "Save" }).click();
  await expect(sheet).toBeHidden();
  await expect(toast(page, /^(Saved|Wed 17 June saved)/)).toBeVisible();
  await page.reload();
  await expect(today.getByText("5 min late")).toBeVisible();
  await expect(page.getByText("115 of 120 min")).toBeVisible();
});

test("a time in the future is refused", async ({ page }) => {
  await join(page);
  await page.locator("[data-time=in]").click();
  const sheet = page.getByRole("dialog");
  await sheet.getByLabel("Punch in").fill("17:00");
  await expect(sheet.getByText(/^It is only 9:4\d am now\.$/)).toBeVisible();
  await expect(sheet.getByRole("button", { name: "Save" })).toBeDisabled();
});

test("earlier days, a half-day cut, and the reason", async ({ page }) => {
  await join(page);
  await openTab(page, "Calendar");
  for (const [day, time] of [
    ["Monday 1 June", "10:30"],
    ["Tuesday 2 June", "10:35"],
  ]) {
    await page.getByRole("button", { name: new RegExp(`^${day}`) }).click();
    await page.getByLabel("Punch in").fill(time);
    await page.getByLabel("Punch out").fill("18:30");
    await page.getByRole("button", { name: "Save", exact: true }).click();
  }
  await expect(toast(page, /Tue 2 June is now a half-day salary cut/)).toBeVisible();
  await openTab(page, "Home");
  await expect(page.getByText("60 of 120 min")).toBeVisible();
  await expect(page.getByText("Half-day salary cut: Tue 2 June")).toBeVisible();
  await expect(page.getByText(/You reached 125 late minutes\. The limit is 120\./)).toBeVisible();
});

test("typed times that were not saved can be opened again", async ({ page }) => {
  await join(page);
  await openTab(page, "Calendar");
  await page.getByRole("button", { name: /^Monday 8 June/ }).click();
  await page.getByLabel("Punch in").fill("09:50");
  if (isPhone(page)) await page.goBack();
  else await page.getByRole("button", { name: /^Tuesday 9 June/ }).click();
  await expect(toast(page, "Changes to Mon 8 June were not saved")).toBeVisible();
  await page.getByRole("button", { name: "Edit again" }).click();
  await expect(page.getByLabel("Punch in")).toHaveValue("09:50");
  await expect(page).toHaveURL("/calendar");
});

test("mark, replace and remove leave", async ({ page }) => {
  await join(page);
  const open = () =>
    page.getByRole("button", { name: isPhone(page) ? "Mark a leave day" : "Mark leave" }).click();
  await open();
  const sheet = page.getByRole("dialog");
  await sheet.getByRole("button", { name: "Tomorrow" }).click();
  await sheet.getByRole("button", { name: "First half" }).click();
  await expect(sheet.getByText("Thu 18 June: Your day starts at 2:00 pm.")).toBeVisible();
  await sheet.getByRole("button", { name: "Mark leave" }).click();
  await expect(toast(page, "Leave marked for Thu 18 June")).toBeVisible();

  await open();
  await sheet.getByRole("button", { name: "Tomorrow" }).click();
  await expect(sheet.getByText(/This replaces first-half leave/)).toBeVisible();
  await sheet.getByRole("button", { name: "Remove leave" }).click();
  await expect(toast(page, "Leave removed for Thu 18 June")).toBeVisible();

  await open();
  await sheet.getByRole("button", { name: "Other date" }).click();
  await sheet.getByLabel("Date").fill("2026-06-20");
  await expect(sheet.getByText("Sat 20 June is already a week off.")).toBeVisible();
  await expect(sheet.getByRole("button", { name: "Mark leave" })).toBeDisabled();
});

test("settings: shift, limit and special dates", async ({ page }) => {
  await join(page);
  await openTab(page, "Settings");
  const sheet = page.getByRole("dialog");
  await page.getByRole("button", { name: /^Shift/ }).click();
  await sheet.getByLabel("Start").fill("08:00");
  await sheet.getByLabel("End").fill("17:00");
  await sheet.getByRole("button", { name: "Save shift" }).click();
  await expect(page.getByText("Mon to Fri, 8:00 am to 5:00 pm")).toBeVisible();

  await page.getByRole("button", { name: /^Monthly late limit/ }).click();
  await sheet.getByLabel("Late minutes allowed each month").fill("90");
  await expect(sheet.getByText("You will have 90 minutes left.")).toBeVisible();
  await sheet.getByRole("button", { name: "Save limit" }).click();
  await expect(page.getByText("90 minutes", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Add a date" }).click();
  await sheet.getByRole("button", { name: "Add date" }).click();
  await expect(sheet.getByText("Choose a date.")).toBeVisible();
  await sheet.getByLabel("Date").fill("2026-06-24");
  await sheet.getByLabel("Holiday name").fill("Sample <b>Day</b>");
  await sheet.getByRole("button", { name: "Add date" }).click();
  await expect(page.getByText("Holiday: Sample <b>Day</b>")).toBeVisible();
  await page.getByRole("button", { name: "Remove Wed 24 June" }).click();
  await expect(toast(page, "Wed 24 June removed")).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("Holiday: Sample <b>Day</b>")).toBeVisible();
});

test("settings: name, password and a new recovery code", async ({ page }) => {
  const { username } = await join(page);
  await openTab(page, "Settings");
  const sheet = page.getByRole("dialog");
  await page.getByRole("button", { name: /^Name and username/ }).click();
  await sheet.getByLabel("Username").fill("nila.varma");
  await sheet.getByRole("button", { name: "Save" }).click();
  await expect(sheet.getByText("This username is taken. Try another one.")).toBeVisible();
  await sheet.getByLabel("Username").fill(username);
  await sheet.getByLabel("Name", { exact: true }).fill("Elin Renamed");
  await sheet.getByRole("button", { name: "Save" }).click();
  await expect(toast(page, "Name and username saved")).toBeVisible();
  await expect(page.locator("main").getByText("Elin Renamed")).toBeVisible();

  await page.getByRole("button", { name: "Change password" }).click();
  await sheet.getByLabel("Current password", { exact: true }).fill("wrong-password");
  await sheet.getByLabel("New password", { exact: true }).fill("brand-new-password");
  await sheet.getByRole("button", { name: "Change password" }).click();
  await expect(sheet.getByText("Current password is not correct.")).toBeVisible();
  await sheet.getByLabel("Current password", { exact: true }).fill("sample-password");
  await sheet.getByRole("button", { name: "Change password" }).click();
  await expect(toast(page, "Password changed")).toBeVisible();

  await page.getByRole("button", { name: /^New recovery code/ }).click();
  await sheet.getByLabel("Current password", { exact: true }).fill("brand-new-password");
  await sheet.getByRole("button", { name: "Make new code" }).click();
  await expect(sheet.locator("code")).toHaveText(/^([2-9A-Z]{4}-){3}[2-9A-Z]{4}$/);
  await page.keyboard.press("Escape");
  await expect(sheet.locator("code")).toBeVisible();
  await sheet.getByLabel("I have saved this code").check();
  await sheet.getByRole("button", { name: "Done" }).click();
  await expect(toast(page, "New recovery code saved")).toBeVisible();

  await page.getByRole("button", { name: "Log out" }).last().click();
  await expect(page).toHaveURL("/login");
  await logIn(page, username, "brand-new-password");
  await expect(page).toHaveURL("/");
});

test("reports: totals, sorting, custom dates and Excel", async ({ page }) => {
  await logIn(page, "nila.varma");
  await expect(page).toHaveURL("/");
  await openTab(page, "Reports");
  await page.getByLabel("Month").selectOption("2026-05");
  await expect(page.getByRole("heading", { name: "Late minutes per day" })).toBeVisible();
  await page.getByLabel("Late days only").check();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download Excel" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("office-tracker-may-2026.xlsx");
  expect((await readFile(await file.path())).subarray(0, 2).toString()).toBe("PK");

  await page.getByRole("button", { name: "Custom dates" }).click();
  await page.getByLabel("From").fill("2026-06-10");
  await page.getByLabel("To", { exact: true }).fill("2026-06-02");
  await expect(page.getByText("Must be on or after 10 June.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Download Excel" })).toBeDisabled();
  await page.getByLabel("From").fill("2026-05-11");
  await expect(page.getByText("Must be on or after")).toBeHidden();
  await expect(page.getByRole("button", { name: "Download Excel" })).toBeEnabled();
});

test("a punch-out from another device is not lost", async ({ page, context }) => {
  await join(page);
  await page.getByRole("button", { name: "Punch in", exact: true }).last().click();
  await expect(toast(page, /^Punched in at/)).toBeVisible();
  await page.locator("[data-time=in]").click();
  const sheet = page.getByRole("dialog");
  await sheet.getByLabel("Punch in").fill("09:31");
  await sheet.getByRole("button", { name: "Save" }).click();
  await expect(sheet).toBeHidden();
  await expect(toast(page, /saved/i)).toBeVisible();

  const other = await context.newPage();
  await other.goto("/");
  await other.getByRole("button", { name: "Punch out", exact: true }).last().click();
  await expect(toast(other, /^Punched out at/)).toBeVisible();

  await page.locator("[data-time=in]").click();
  await sheet.getByLabel("Punch in").fill("09:32");
  await sheet.getByRole("button", { name: "Save" }).click();
  await expect(toast(page, /was changed on another device/)).toBeVisible();
  await page.reload();
  await expect(page.locator("[data-time=in]")).toContainText("9:31 am");
  await expect(page.locator("[data-time=out]")).toContainText(/9:4\d am/);
});

test("after a logout in another tab, a tap goes to the login page", async ({ page }) => {
  await join(page);
  await page.context().clearCookies();
  await page.getByRole("button", { name: "Punch in", exact: true }).last().click();
  await expect(page).toHaveURL("/login");
});

test("a lost connection saves nothing and says so", async ({ page, context, errors }) => {
  await join(page);
  await context.setOffline(true);
  await page.getByRole("button", { name: "Punch in", exact: true }).last().click();
  await expect(toast(page, /^Not saved\. Check your connection/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Not punched in" })).toBeVisible();
  await context.setOffline(false);
  /* The browser itself logs every request that failed. */
  errors.length = 0;
  await page.getByRole("button", { name: "Punch in", exact: true }).last().click();
  await expect(toast(page, /^Punched in at/)).toBeVisible();
});

test("the tab that was tapped has the brand colour", async ({ page, isMobile }) => {
  test.skip(!isMobile, "A computer has a menu in place of tabs, and a mouse.");
  await join(page);
  const tab = page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Calendar" });
  await tab.click();
  await expect(page).toHaveURL("/calendar");
  /* A phone keeps the hover state of the last tap. */
  expect(await tab.evaluate((element) => element.matches(":hover"))).toBe(true);
  await expect(tab).toHaveCSS("color", "rgb(42, 75, 208)");
});
