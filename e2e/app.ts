import { test as base, expect, type Page } from "@playwright/test";
import { DEMO_INVITE_CODE, DEMO_PASSWORD } from "../scripts/demo-people";

export { expect };

/**
 * Each test comes from its own network address, so the limit on tries does not mix them. A test fails when
 * the page logs an error.
 */
export const test = base.extend<{ errors: string[] }>({
  extraHTTPHeaders: async ({}, provide) => {
    const part = () => Math.floor(Math.random() * 250) + 1;
    await provide({ "x-forwarded-for": `10.${part()}.${part()}.${part()}` });
  },
  errors: [
    async ({ page }, provide) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(`${message.text()} ${message.location().url}`);
      });
      await provide(errors);
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});

/* Random, because tests run at the same moment. */
export const newUsername = () => `test.${crypto.randomUUID().slice(0, 13)}`;

export async function logIn(page: Page, username: string, password = DEMO_PASSWORD) {
  await page.goto("/login");
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
}

/** Fills the sign-up form and gives back the recovery code. */
export async function signUp(page: Page, username: string, name = "Elin Sample"): Promise<string> {
  await page.goto("/sign-up");
  await page.getByLabel("Name", { exact: true }).fill(name);
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password", { exact: true }).fill(DEMO_PASSWORD);
  await page.getByLabel("Invite code").fill(DEMO_INVITE_CODE);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "Save your recovery code" })).toBeVisible();
  return (await page.locator("code").textContent()) ?? "";
}

export async function finishSetup(page: Page) {
  await page.getByLabel("I have saved this code").check();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Set your working hours" })).toBeVisible();
  await page.getByRole("button", { name: "Save and continue" }).click();
  await expect(page).toHaveURL("/");
}

/** A new person who has finished the setup and is logged in. */
export async function join(page: Page, name?: string) {
  const username = newUsername();
  const recoveryCode = await signUp(page, username, name);
  await finishSetup(page);
  return { username, recoveryCode };
}
