import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";

/** Asks a question in the terminal. With `isHidden` the typed text is not shown. */
export async function ask(question: string, { isHidden = false } = {}): Promise<string> {
  let isMuted = false;
  const output = new Writable({
    write(chunk, _encoding, done) {
      if (!isMuted) process.stdout.write(chunk);
      done();
    },
  });
  const lines = createInterface({ input: process.stdin, output, terminal: process.stdin.isTTY });
  const answer = lines.question(question);
  isMuted = isHidden;
  const text = await answer;
  lines.close();
  if (isHidden) process.stdout.write("\n");
  /* A password is kept exactly as typed. */
  return isHidden ? text : text.trim();
}
