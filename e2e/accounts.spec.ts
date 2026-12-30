import type { Page } from "@playwright/test";
import { DEMO_PASSWORD } from "../scripts/demo-people";
import { expect, finishSetup, join, logIn, newUsername, signUp, test } from "./app";

test("sign up, save the code, set the hours and stay logged in", async ({ page }) => {
  const code = await signUp(page, newUsername());
  expect(code).toMatch(/^([2-9A-Z]{4}-){3}[2-9A-Z]{4}$/);
  await expect(page.getByRole("button", { name: "Continue" })).toBeDisabled();

  /* Back must not lose the code. */
  await page.goBack();
  await expect(page.locator("code")).toHaveText(code);

  await finishSetup(page);
  await page.reload();
  await expect(page).toHaveURL("/");
});

test("the recovery code is shown only once", async ({ page }) => {
  const code = await signUp(page, newUsername());
  await page.reload();
  await expect(page.getByRole("heading", { name: "This code is no longer shown" })).toBeVisible();
  await expect(page.getByText(code)).toHaveCount(0);
  await page.getByRole("link", { name: "Go on to your working hours" }).click();
  await expect(page).toHaveURL("/setup");
});

test("sign-up explains each mistake and tells what the admin sees", async ({ page }) => {
  await page.goto("/sign-up");
  await expect(page.getByText("The admin can see your attendance")).toBeVisible();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Enter your name.")).toBeVisible();
  await expect(page.getByText("Enter a username.")).toBeVisible();
  await expect(page.getByText("Enter the invite code from your admin.")).toBeVisible();
  await expect(page.getByLabel("Name", { exact: true })).toBeFocused();
  await page.getByLabel("Name", { exact: true }).fill("Elin");
  await expect(page.getByText("Enter your name.")).toBeHidden();
});

test("log in and out", async ({ page }) => {
  await logIn(page, "nila.varma", "wrong-password");
  const alert = page.getByRole("alert").filter({ hasText: "Username or password is not correct" });
  await expect(alert).toBeVisible();
  await expect(page).toHaveURL("/login");
  await page.getByLabel("Password", { exact: true }).fill(DEMO_PASSWORD);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL("/");
  await page.goto("/login");
  await expect(page).toHaveURL("/");
});

test("a visitor sees only the login page", async ({ page }) => {
  for (const address of ["/", "/calendar", "/reports", "/settings", "/admin", "/admin/users"]) {
    await page.goto(address);
    await expect(page).toHaveURL("/login");
  }
});

test("a disabled person cannot log in", async ({ page }) => {
  await logIn(page, "ines.falk");
  await expect(page.getByText("This account is disabled. Ask your admin.")).toBeVisible();
});

test("forgot password: the code works once and logs out other phones", async ({
  page,
  browser,
}) => {
  const { username, recoveryCode } = await join(page);
  const other = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": "10.9.9.9" } });
  const phone = await other.newPage();
  await phone.goto("/forgot-password");
  const reset = async (code: string, password: string) => {
    await phone.getByLabel("Username").fill(username);
    await phone.getByLabel("Recovery code").fill(code);
    await phone.getByLabel("New password", { exact: true }).fill(password);
    await phone.getByRole("button", { name: "Set new password" }).click();
  };
  await reset(recoveryCode, "another-password");
  await expect(phone.getByRole("heading", { name: "Save your recovery code" })).toBeVisible();
  await expect(phone.locator("code")).not.toHaveText(recoveryCode);
  await phone.getByLabel("I have saved this code").check();
  await phone.getByRole("button", { name: "Continue" }).click();
  await expect(phone.getByText("Your password is changed. Log in with it.")).toBeVisible();

  await page.reload();
  await expect(page).toHaveURL("/login");

  await phone.goto("/forgot-password");
  await reset(recoveryCode, "third-password");
  await expect(phone.getByText("Username or recovery code is not correct")).toBeVisible();
  await logIn(phone, username, "another-password");
  await expect(phone).toHaveURL("/");
  await other.close();
});

test("too many wrong tries stop the login for a while", async ({ page }) => {
  const { username } = await join(page);
  await page.context().clearCookies();
  for (let index = 0; index < 5; index += 1) {
    await logIn(page, username, `wrong-${index}`);
    await expect(page.getByText("Username or password is not correct")).toBeVisible();
  }
  await logIn(page, username);
  await expect(page.getByText("Too many tries. Wait 15 minutes, then try again.")).toBeVisible();
});

test("first setup checks the hours", async ({ page }) => {
  await signUp(page, newUsername());
  await page.getByLabel("I have saved this code").check();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Late minutes allowed each month").fill("0");
  await page.getByRole("button", { name: "Save and continue" }).click();
  await expect(page.getByText("Enter a whole number from 1 to 600.")).toBeVisible();
  await page.getByLabel("Late minutes allowed each month").fill("60");
  await page.getByLabel("Start", { exact: true }).fill("22:00");
  await page.getByLabel("End", { exact: true }).fill("06:00");
  await expect(page.getByText("Ends next day")).toBeVisible();
  await page.getByRole("button", { name: "Save and continue" }).click();
  await expect(page).toHaveURL("/");
});

/** Tries again while the login page loads as a new document. */
const expectNoTrace = (page: Page, name: string) =>
  expect(async () => expect((await page.content()).includes(name)).toBe(false)).toPass({
    timeout: 5000,
  });

test("after a log out nothing of the person before stays in the tab", async ({
  page,
  isMobile,
}) => {
  const isClean = async (name: string) => {
    await expect(page).toHaveURL("/login");
    await expectNoTrace(page, name);
    await expect(page.getByLabel("Username")).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL("/login");
    await expect(page.getByLabel("Username")).toBeVisible();
    await expectNoTrace(page, name);
  };

  await logIn(page, "sample.admin");
  await expect(page).toHaveURL("/");
  await page.goto("/admin");
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Users" }).click();
  await expect(page.getByText("Theo Vance").first()).toBeVisible();
  if (isMobile) {
    await page.getByRole("link", { name: "My attendance" }).filter({ visible: true }).click();
    await page.getByRole("link", { name: "Settings" }).filter({ visible: true }).click();
    await page.getByRole("main").getByRole("button", { name: "Log out" }).click();
  } else await page.getByRole("button", { name: "Log out" }).filter({ visible: true }).click();
  await isClean("Theo Vance");

  const name = "Gone Afterwards";
  await join(page, name);
  await page.getByRole("link", { name: "Settings" }).filter({ visible: true }).click();
  await expect(page.getByText(name).filter({ visible: true }).first()).toBeVisible();
  await page.getByRole("main").getByRole("button", { name: "Log out" }).click();
  await isClean(name);
});

test("the tab is also clean when the login ended in another tab", async ({ page }) => {
  await logIn(page, "sample.admin");
  await expect(page).toHaveURL("/");
  await page.goto("/admin/users");
  await expect(page.getByText("Theo Vance").first()).toBeVisible();
  await page.context().clearCookies();
  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Summary" })
    .click();
  await expect(page).toHaveURL("/login");
  await expectNoTrace(page, "Theo Vance");
});
