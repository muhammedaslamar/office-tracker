import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { rmSync } from "node:fs";

/** Only one program can use the local database folder. A second one would damage it. */
export async function lockFolder(folder: string): Promise<() => void> {
  const file = `${folder}.lock`;
  await mkdir(folder, { recursive: true });
  try {
    await writeFile(file, String(process.pid), { flag: "wx" });
  } catch {
    const owner = Number(await readFile(file, "utf8"));
    if (owner !== process.pid && isRunning(owner))
      throw new Error("The app is using the local database. Stop the app first, then try again.");
    await rm(file, { force: true });
    await writeFile(file, String(process.pid), { flag: "wx" });
  }
  const unlock = () => rmSync(file, { force: true });
  process.once("exit", unlock);
  return unlock;
}

function isRunning(processId: number): boolean {
  try {
    process.kill(processId, 0);
    return true;
  } catch {
    return false;
  }
}
