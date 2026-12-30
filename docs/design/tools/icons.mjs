/* Rebuilds js/icons.js from Lucide: node docs/design/tools/icons.mjs <path to lucide-static/icons> */
import { readFileSync, writeFileSync } from "node:fs";

const NAMES =
  `house calendar file-text settings clock list chart-no-axes-column users chevron-left chevron-right
chevron-down chevrons-up-down arrow-up arrow-down pencil check x circle-alert triangle-alert info search download
ellipsis log-out log-in calendar-plus calendar-x copy key-round user-x user-check trash-2 plus minus filter moon
arrow-left rotate-ccw eye eye-off sun lock ticket`.split(/\s+/);

const folder = process.argv[2];
const icons = NAMES.map((name) => {
  const svg = readFileSync(`${folder}/${name}.svg`, "utf8");
  const shapes = svg.replace(/<!--[\s\S]*?-->/g, "").replace(/<\/?svg[^>]*>/g, "");
  return [name, shapes.replace(/\s*\n\s*/g, "").trim()];
});

writeFileSync(
  new URL("../js/icons.js", import.meta.url),
  `/* Lucide icons (ISC licence, https://lucide.dev). Built by tools/icons.mjs. */
window.OT = window.OT || {};
OT.icons = ${JSON.stringify(Object.fromEntries(icons), null, 2)};
`,
);
console.log(`Wrote ${icons.length} icons.`);
