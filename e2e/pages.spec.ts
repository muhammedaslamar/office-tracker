import { expect, logIn, test } from "./app";

test("an unknown address shows a way back", async ({ page, errors }) => {
  await logIn(page, "nila.varma");
  await expect(page).toHaveURL("/");
  await page.goto("/no-such-page");
  await expect(page.getByRole("heading", { name: "This page was not found" })).toBeVisible();
  await page.getByRole("link", { name: "Go to Home" }).click();
  await expect(page).toHaveURL("/");
  /* The browser itself logs the 404. */
  errors.length = 0;
});

test("the app can be put on a home screen", async ({ request }) => {
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest).toMatchObject({ name: "Office Tracker", display: "standalone" });
  for (const { src } of manifest.icons) {
    const icon = await request.get(src);
    expect(icon.headers()["content-type"]).toBe("image/png");
  }
});
