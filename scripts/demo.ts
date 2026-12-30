import { spawn, spawnSync } from "node:child_process";
import { DEMO_TODAY } from "./demo-people";

/* The demo has its own database and its own clock, so the made-up office is always at work. */
const env = {
  ...process.env,
  DATABASE_URL: "",
  LOCAL_DATABASE: ".data/demo",
  TEST_NOW: `${DEMO_TODAY}T05:41:00Z`,
};
const NEXT = "node_modules/next/dist/bin/next";

/** Runs one step without its output. A step that fails shows what happened and ends the demo. */
function prepare(...input: string[]) {
  const { status, stdout, stderr } = spawnSync(process.execPath, input, { env, encoding: "utf8" });
  if (status === 0) return;
  console.error(stdout, stderr);
  process.exit(1);
}

console.log("Preparing the app. This takes about half a minute.");
prepare("node_modules/tsx/dist/cli.mjs", "scripts/demo-seed.ts", "--keep");
prepare(NEXT, "build");

const server = spawn(process.execPath, [NEXT, "start", ...process.argv.slice(2)], {
  env,
  stdio: ["inherit", "pipe", "inherit"],
});
let output = "";
server.stdout.on("data", (text: Buffer) => {
  if (output.includes("Ready")) return;
  output += text;
  if (!output.includes("Ready")) return;
  const port = output.match(/Local:.*:(\d+)/)?.[1] ?? "3000";
  console.log(`
Open      http://localhost:${port}
User      nila.varma
Admin     sample.admin
Password  sample-password

Press Ctrl + C to stop.`);
});
server.on("exit", (code) => process.exit(code ?? 0));
/* Ctrl + C reaches the server too. This waits until it has closed its database. */
process.on("SIGINT", () => {});
process.on("SIGTERM", () => server.kill());
