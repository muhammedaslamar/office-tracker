import { DEMO_INVITE_CODE } from "../scripts/demo-people";
import { expect, logIn, newUsername, test } from "./app";

test("a new invite code stops the old one", async ({ page, browser }) => {
  await logIn(page, "sample.admin");
  await expect(page).toHaveURL("/");
  await page.goto("/admin/users");
  await page.getByRole("button", { name: "Change code" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Change code" }).click();
  await expect(page.getByText(/^The new invite code is/).first()).toBeVisible();
  const shown = page.locator(".invite code");
  await expect(shown).not.toHaveText(DEMO_INVITE_CODE);
  const code = (await shown.textContent()) ?? "";

  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto("/sign-up");
  await visitor.getByLabel("Name", { exact: true }).fill("Elin Sample");
  await visitor.getByLabel("Username").fill(newUsername());
  await visitor.getByLabel("Password", { exact: true }).fill("sample-password");
  await visitor.getByLabel("Invite code").fill(DEMO_INVITE_CODE);
  await visitor.getByRole("button", { name: "Create account" }).click();
  await expect(visitor.getByText(/^This invite code does not work/)).toBeVisible();
  await visitor.getByLabel("Invite code").fill(code);
  await visitor.getByRole("button", { name: "Create account" }).click();
  await expect(visitor.getByRole("heading", { name: "Save your recovery code" })).toBeVisible();
});
