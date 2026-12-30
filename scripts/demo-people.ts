import type { ShiftTimes } from "@/domain/schedule";

/** Made-up people, the same as in the design. Every number is a made-up late minute. */
export interface DemoPerson {
  name: string;
  shift?: ShiftTimes;
  /** Day of the month and late minutes. */
  may: Record<number, number>;
  june: Record<number, number>;
  leave?: Record<string, "full" | "first" | "second">;
  noOut?: string[];
  edited?: Record<string, string>;
  isNotIn?: boolean;
  isDisabled?: boolean;
}

export const OFFICE: ShiftTimes = { start: 570, end: 1110 };
const EARLY: ShiftTimes = { start: 480, end: 1020 };
const NIGHT: ShiftTimes = { start: 1320, end: 1800 };

export const DEMO_TODAY = "2026-06-17";
export const DEMO_HOLIDAY = { date: "2026-06-15", name: "Mid-year holiday" };
/** For trying the app on your own computer only. */
export const DEMO_PASSWORD = "sample-password";
export const DEMO_ADMIN = { name: "Sample Admin", username: "sample.admin" };
/** The admin works in the same office. */
export const DEMO_ADMIN_DAYS: DemoPerson = {
  name: DEMO_ADMIN.name,
  may: { 13: 8 },
  june: { 11: 5 },
  isNotIn: true,
};
export const DEMO_INVITE_CODE = "SAMPLE-CODE";

export const DEMO_PEOPLE: DemoPerson[] = [
  {
    name: "Nila Varma",
    may: { 5: 40, 14: 50, 20: 30, 27: 25 },
    june: { 2: 4, 4: 2, 8: 9, 10: 7, 12: 25, 17: 11 },
    leave: { "05-26": "full", "06-09": "full" },
    noOut: ["06-16"],
    edited: { "06-10": "2026-06-11", "06-12": "2026-06-13" },
  },
  {
    name: "Owen Hart",
    may: { 7: 12, 19: 21 },
    june: { 2: 40, 5: 50, 11: 30, 16: 25 },
    leave: { "06-09": "full" },
    edited: { "06-11": "2026-06-12" },
  },
  { name: "Tara Quill", may: { 8: 6 }, june: { 3: 12, 17: 6 }, leave: { "05-22": "full" } },
  { name: "Milo Brandt", may: { 6: 14, 13: 28, 21: 35 }, june: { 1: 18, 9: 22, 12: 31, 17: 19 } },
  { name: "Asha Penrose", may: { 12: 9 }, june: {}, leave: { "06-16": "full", "06-17": "full" } },
  { name: "Joss Linden", may: {}, june: { 4: 8 }, isNotIn: true },
  { name: "Ravi Solano", shift: NIGHT, may: { 18: 10 }, june: { 5: 3, 10: 14 }, isNotIn: true },
  {
    name: "Elin Marsh",
    shift: EARLY,
    may: { 14: 33, 20: 17 },
    june: { 2: 55, 3: 20, 10: 48, 17: 5 },
  },
  { name: "Theo Vance", may: { 26: 11 }, june: { 11: 6 }, leave: { "06-04": "first" } },
  { name: "Priya Lowell", may: { 15: 7 }, june: { 8: 16, 16: 9 }, noOut: ["06-11"] },
  { name: "Callum Reyes", may: { 21: 4 }, june: {}, leave: { "06-17": "full" } },
  {
    name: "Ines Falk",
    may: { 19: 23 },
    june: { 1: 27, 12: 33 },
    isNotIn: true,
    isDisabled: true,
  },
];
