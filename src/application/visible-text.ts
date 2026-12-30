export const NAME_LENGTH = 60;

/** Some languages and emoji need the two joining characters inside a word. */
const JOINERS = "\\u200c\\u200d";
/** Other hidden characters can turn text around or break tables and file names. */
const ALLOWED = new RegExp(`^(?:[${JOINERS}]|[^\\p{Cc}\\p{Cf}\\p{Zl}\\p{Zp}])*$`, "u");
const VISIBLE = new RegExp(`[^\\s${JOINERS}]`, "u");

export const hasOnlyVisibleText = (text: string) => ALLOWED.test(text);

/** Checks a name of a person or a holiday. */
export function nameProblem(text: string, missing: string): string | undefined {
  if (!VISIBLE.test(text)) return missing;
  if (text.trim().length > NAME_LENGTH) return `Use at most ${NAME_LENGTH} characters.`;
  return hasOnlyVisibleText(text.trim()) ? undefined : "Use only letters, numbers and signs.";
}
