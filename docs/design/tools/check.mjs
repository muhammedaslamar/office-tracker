/* Checks the prototype in Chrome: npm run design:check [-- <folder for screenshots>]
   Every scene and page, at seven widths: script errors, sideways scrolling, touch target height below 1024 px
   and accessibility (axe). The two gallery pages skip the touch check, and All screens skips axe, because
   it only shows other screens in frames. */
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { chromium } from "@playwright/test";

const WIDTHS = [320, 360, 390, 720, 768, 1024, 1440];
const PAGES = ["all-screens", "design-system"];
const AT_ONCE = 8;
const shots = process.argv[2];
const axePath = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const site = new URL("../index.html", import.meta.url).href;

const browser = await chromium.launch({ channel: "chrome" });
if (shots) mkdirSync(shots, { recursive: true });

async function open(hash, width) {
  const context = await browser.newContext({
    viewport: { width, height: width < 700 ? 844 : 900 },
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(`script error: ${error.message}`));
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  await page.goto(`${site}#${hash}`);
  await page.evaluate(() => document.fonts.ready);
  return { context, page, errors };
}

/** Runs in the page. Links in a sentence, and names in a row that opens as a whole, may be small. */
function measure(isTouch) {
  const found = [];
  const width = document.documentElement.scrollWidth;
  if (width > innerWidth) found.push(`scrolls sideways (${width}px)`);
  for (const table of document.querySelectorAll("#main table")) {
    if (getComputedStyle(table.parentElement).overflowX === "auto") continue;
    const over =
      table.getBoundingClientRect().right - table.parentElement.getBoundingClientRect().right;
    if (over > 1) found.push(`table is ${Math.round(over)}px wider than its card`);
  }
  if (!isTouch) return found;
  const scope = document.querySelector("dialog[open]") ?? document.getElementById("main");
  for (const element of scope.querySelectorAll("button, a, select, input")) {
    const box = (element.closest("label") ?? element).getBoundingClientRect();
    const inText = element.matches("p a, tr[data-action] :is(a, .person, .report-date)");
    if (box.width && !inText && box.height < 43.5) {
      found.push(
        `small target, ${Math.round(box.height)}px high: ${element.ariaLabel ?? element.textContent.trim()}`,
      );
    }
  }
  return found;
}

async function check(hash, width) {
  const { context, page, errors } = await open(hash, width);
  const isTouch = width < 1024 && !PAGES.includes(hash);
  const found = [...errors, ...(await page.evaluate(measure, isTouch))];
  if (hash !== "all-screens") {
    await page.addScriptTag({ path: axePath });
    const violations = await page.evaluate(async () => {
      const result = await window.axe.run(document, {
        runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
      });
      return result.violations.map(
        (v) => `${v.id} (${v.nodes.length}): ${v.nodes[0].html.slice(0, 120)}`,
      );
    });
    found.push(...violations);
  }
  if (shots) await page.screenshot({ path: `${shots}/${hash}-${width}.png` });
  await context.close();
  return found.map((text) => `${hash} at ${width}px: ${text}`);
}

const start = await open("app-home", 390);
const scenes = await start.page.evaluate(() =>
  Object.keys(window.OT.scenes).map((name) => `scene-${name}`),
);
await start.context.close();

const jobs = [...scenes, ...PAGES].flatMap((hash) => WIDTHS.map((width) => [hash, width]));
const problems = [];
const work = async () => {
  for (let job = jobs.pop(); job; job = jobs.pop()) problems.push(...(await check(...job)));
};
const total = jobs.length;
await Promise.all(Array.from({ length: AT_ONCE }, work));
await browser.close();

console.log([...new Set(problems)].sort().join("\n") || "No problems found.");
console.log(
  `Checked ${scenes.length + PAGES.length} pages at ${WIDTHS.length} widths, ${total} checks.`,
);
process.exitCode = problems.length ? 1 : 0;
