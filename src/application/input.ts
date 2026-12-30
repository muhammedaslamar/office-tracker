import { z } from "zod";
import { daysApart, isIsoDate, isIsoMonth } from "@/domain/calendar-date";
import { isTimeZone, MINUTES_IN_DAY } from "@/domain/local-time";
import { MAX_LIMIT } from "@/domain/schedule";
import { RECORD_STATUSES } from "./admin-people";
import { hasOnlyVisibleText, nameProblem } from "./visible-text";

/** Shapes of everything the browser can send. The server checks each of them again. */
export const PASSWORD_LENGTH = { min: 8, max: 128 };

export const dateInput = z.string().refine(isIsoDate, "Choose a date.");
const clockInput = z
  .number()
  .int()
  .min(0)
  .max(MINUTES_IN_DAY - 1);
export const leaveInput = z.enum(["full", "first", "second"]);

/* Saved times can be on the day before or after, so they are not clock times. */
export const savedDayInput = z.object({
  in: z.number().int().optional(),
  out: z.number().int().optional(),
  leave: leaveInput.optional(),
});

export const dayInput = z.strictObject({
  date: dateInput,
  in: clockInput.optional(),
  out: clockInput.optional(),
  leave: leaveInput.optional(),
  was: savedDayInput,
});

const shiftInput = z
  .strictObject({ start: clockInput, end: z.number().int() })
  .refine(({ start, end }) => end > start && end < start + MINUTES_IN_DAY, "Check the times.");

const dayShift = shiftInput.nullable();
export const weekInput = z.strictObject({
  mon: dayShift,
  tue: dayShift,
  wed: dayShift,
  thu: dayShift,
  fri: dayShift,
  sat: dayShift,
  sun: dayShift,
});

export const limitInput = z.number().int().min(1).max(MAX_LIMIT);

const text = (missing: string) =>
  z
    .string()
    .trim()
    .superRefine((value, context) => {
      const message = nameProblem(value, missing);
      if (message) context.addIssue({ code: "custom", message });
    });

export const specialDayInput = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("holiday"), name: text("Enter the name of the holiday.") }),
  z.strictObject({ kind: z.literal("week-off") }),
  z
    .strictObject({ kind: z.literal("timing"), start: clockInput, end: z.number().int() })
    .refine(({ start, end }) => end > start && end < start + MINUTES_IN_DAY, "Check the times."),
]);

export const nameInput = text("Enter your name.");
export const usernameInput = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Enter a username.")
  .min(3, "Use at least 3 characters.")
  .max(30, "Use at most 30 characters.")
  .regex(/^[a-z0-9._-]+$/, "Use only letters, numbers, dots and dashes.");
export const passwordInput = z
  .string()
  .min(1, "Enter a new password.")
  .min(PASSWORD_LENGTH.min, `Use at least ${PASSWORD_LENGTH.min} characters.`)
  .max(PASSWORD_LENGTH.max, `Use at most ${PASSWORD_LENGTH.max} characters.`);
export const timeZoneInput = z.string().max(60).refine(isTimeZone);

export const signUpInput = z.object({
  name: nameInput,
  username: usernameInput,
  password: passwordInput,
  inviteCode: z.string().trim().min(1, "Enter the invite code from your admin.").max(40),
  timeZone: timeZoneInput,
});
/** Any username someone can type. Only its shape is checked, so the answer does not say more. */
const typedUsername = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Enter your username.")
  .max(100, "Check your username.")
  .refine(hasOnlyVisibleText, "Check your username.");

export const logInInput = z.object({
  username: typedUsername,
  password: z.string().min(1, "Enter your password.").max(200),
});
export const recoverInput = z.object({
  username: typedUsername,
  recoveryCode: z.string().trim().min(1, "Enter your recovery code.").max(60),
  password: passwordInput,
});
export const renameInput = z.object({ name: nameInput, username: usernameInput });
export const currentPasswordInput = z.string().min(1, "Enter your current password.").max(200);
export const changePasswordInput = z
  .object({
    current: currentPasswordInput,
    password: passwordInput,
  })
  .refine(({ current, password }) => current !== password, {
    path: ["password"],
    message: "Choose a password that is different from the current one.",
  });

/** Two dates in the right order, at most ten years apart. */
export const rangeInput = z
  .object({ from: dateInput, to: dateInput })
  .refine(({ from, to }) => from <= to && daysApart(from, to) < 3_660, {
    path: ["to"],
    message: "Choose other dates.",
  });

/* What an admin asks for */
export const idInput = z.uuid();
export const monthInput = z.string().refine(isIsoMonth);
const query = z.string().max(100);
export const recordFiltersInput = z.object({
  person: z.union([z.literal("all"), idInput]),
  status: z.enum(RECORD_STATUSES.map(([key]) => key)),
  query,
  isLateOnly: z.boolean(),
});
export const adminFileInput = z.union([
  z
    .object({ report: z.literal("attendance") })
    .and(rangeInput)
    .and(recordFiltersInput),
  z.object({ report: z.literal("person"), id: idInput }).and(rangeInput),
  z.object({ report: z.literal("summary"), month: monthInput, query }),
]);

export type FieldErrors = Record<string, string>;

/** The first message for each field. */
export function fieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const { path, message } of error.issues) errors[String(path[0] ?? "form")] ??= message;
  return errors;
}
