/* Builds the static design preview: npm run design:build */
import { mkdirSync, writeFileSync } from "node:fs";
import { desktopScreens } from "./desktop.mjs";
import { gallery } from "./gallery.mjs";
import { phoneScreens } from "./phone.mjs";

const root = new URL("../", import.meta.url);

const page = ({ title, body, kind }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} | Office Tracker design</title>
<link rel="stylesheet" href="../tokens.css">
<link rel="stylesheet" href="../components.css">
<link rel="stylesheet" href="../${kind}.css">
</head>
<body>
${body}
</body>
</html>
`;

mkdirSync(new URL("screens/", root), { recursive: true });
for (const screen of [...phoneScreens, ...desktopScreens]) {
  writeFileSync(new URL(`screens/${screen.id}.html`, root), page(screen));
}
writeFileSync(new URL("index.html", root), gallery(phoneScreens, desktopScreens));
console.log(`Built ${phoneScreens.length + desktopScreens.length} screens.`);
