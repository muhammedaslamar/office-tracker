/* Takes a screenshot of every screen and checks it: npm run design:check
   Fails on sideways scrolling, small touch targets on the phone, and accessibility problems. */
import { createRequire } from "node:module";
import { chromium } from "@playwright/test";
import { desktopScreens } from "./desktop.mjs";
import { phoneScreens } from "./phone.mjs";

const root = new URL("../", import.meta.url);
const axePath = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const browser = await chromium.launch({ channel: "chrome" });
const SIZES = { phone: { width: 390, height: 844 }, desktop: { width: 1440, height: 900 } };
const problems = [];

async function check({ id, kind }) {
  const context = await browser.newContext({ viewport: SIZES[kind], deviceScaleFactor: 2 });
  const page = await context.newPage();
  await page.goto(new URL(`screens/${id}.html`, root).href);
  await page.evaluate(() => document.fonts.ready);
  // Make the window as tall as the page, so the tab bar sits at the bottom of the picture.
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.setViewportSize({ ...SIZES[kind], height });
  await page.screenshot({
    path: new URL(`screenshots/${id}.png`, root).pathname.replaceAll("%20", " "),
    fullPage: true,
  });
  await page.addScriptTag({ path: axePath });
  const found = await page.evaluate(async (isPhone) => {
    const list = [];
    const width = document.documentElement.scrollWidth;
    if (width > innerWidth) list.push(`scrolls sideways (${width}px)`);
    if (isPhone) {
      for (const el of document.querySelectorAll("button, .button, .tabs a, .link-row, .input")) {
        const box = el.getBoundingClientRect();
        if (!el.closest("[inert]") && (box.height < 43.5 || box.width < 43.5)) {
          list.push(
            `small target ${Math.round(box.width)}x${Math.round(box.height)}: ${el.textContent.trim()}`,
          );
        }
      }
    }
    const { violations } = await window.axe.run(document, {
      runOnly: ["wcag2a", "wcag2aa", "wcag21aa"],
    });
    for (const v of violations)
      list.push(`${v.id}: ${v.nodes[0].html.slice(0, 140)} (${v.nodes.length})`);
    return list;
  }, kind === "phone");
  problems.push(...found.map((text) => `${id}: ${text}`));
  await context.close();
}

const screens = [...phoneScreens, ...desktopScreens];
for (let i = 0; i < screens.length; i += 4) await Promise.all(screens.slice(i, i + 4).map(check));
await browser.close();
console.log(problems.join("\n") || `Checked ${screens.length} screens, no problems.`);
process.exitCode = problems.length ? 1 : 0;
