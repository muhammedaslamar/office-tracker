import { spawnSync } from "node:child_process";
import { DEMO_TODAY } from "./demo-people";

/* The demo has its own database and its own clock, so the made-up office is always at work. */
const env = {
  ...process.env,
  DATABASE_URL: "",
  LOCAL_DATABASE: ".data/demo",
  TEST_NOW: `${DEMO_TODAY}T05:41:00Z`,
};
const run = (file: string, ...input: string[]) =>
  spawnSync(process.execPath, [`node_modules/${file}`, ...input], { env, stdio: "inherit" });

run("tsx/dist/cli.mjs", "scripts/demo-seed.ts");
console.log(
  "\nLog in as nila.varma, or as the admin sample.admin. The password is sample-password.\n",
);
run("next/dist/bin/next", "dev", ...process.argv.slice(2));
