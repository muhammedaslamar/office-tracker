"use client";

import { type FormEvent, useState } from "react";
import { addSpecialDay } from "@/app/actions/attendance";
import * as rules from "@/application/schedule";
import { NAME_LENGTH, nameProblem } from "@/application/visible-text";
import { type IsoDate, isIsoDate, monthOf } from "@/domain/calendar-date";
import { firstDateOf } from "@/domain/day";
import { formatDate, plural, toTimeInput } from "@/domain/format";
import { DEFAULT_WEEK, type SpecialDay } from "@/domain/schedule";
import { summarizeMonth } from "@/domain/summary";
import { useAttendance } from "../attendance/provider";
import { type Option, Segmented } from "../parts/choices";
import { Field } from "../parts/field";
import { Sheet } from "../parts/sheet";
import { SheetForm } from "./sheet-form";
import { TimePair } from "./shift-editor";
import { readShift, type TypedTimes } from "./shift-times";

type Kind = SpecialDay["kind"];
const KINDS: readonly Option<Kind>[] = [
  ["holiday", "Holiday"],
  ["week-off", "Week off"],
  ["timing", "Other hours"],
];
const EFFECTS: Record<Kind, string> = {
  holiday: "No punches needed on this day.",
  "week-off": "No punches needed on this day.",
  timing: "Late minutes are counted from this start time.",
};
/** While a year is being typed the date starts with 0. */
const isWhole = (date: string) => isIsoDate(date) && date >= "1000";

export function SpecialDaySheet({ onClose }: { onClose: () => void }) {
  const { me, now, change } = useAttendance();
  const usual = Object.values(me.schedule.shifts.at(-1)!.week).find(Boolean) ?? DEFAULT_WEEK.mon!;
  const [kind, setKind] = useState<Kind>("holiday");
  const [date, setDate] = useState("");
  const [name, setName] = useState("");
  const [times, setTimes] = useState<TypedTimes>({
    start: toTimeInput(usual.start),
    end: toTimeInput(usual.end),
  });
  const [isTried, setTried] = useState(false);

  const read = readShift(times);
  const dateProblem = isWhole(date) ? problemOf(date) : "Choose a date.";
  const wrongName = nameProblem(name, "Enter the name of the holiday.");

  function problemOf(day: IsoDate) {
    return rules.addSpecialDay(me, now, day, { kind: "week-off" }).problem;
  }
  function specialDay(): SpecialDay | null {
    if (kind === "holiday") return wrongName ? null : { kind, name: name.trim() };
    if (kind === "week-off") return { kind };
    return read.shift ? { kind, ...read.shift } : null;
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTried(true);
    const day = specialDay();
    if (dateProblem || !day) {
      const wrong = dateProblem
        ? "special-date"
        : kind === "holiday"
          ? "special-name"
          : `special-${read.shift ? "start" : read.wrong}`;
      return document.getElementById(wrong)?.focus();
    }
    const isSaved = change({
      decide: (person, moment) => rules.addSpecialDay(person, moment, date, day),
      send: () => addSpecialDay(date, day),
      message: `${formatDate(date)} added`,
    });
    if (isSaved) onClose();
  }

  function effect(): string {
    if (dateProblem) return "";
    const late =
      kind === "timing"
        ? 0
        : summarizeMonth(me, monthOf(date), now).days.find((day) => day.date === date)!.late;
    const lost = late ? ` Its ${plural(late, "late minute")} will no longer count.` : "";
    const replaces = me.schedule.specialDays[date] ? " This replaces what is there now." : "";
    return `${formatDate(date)}. ${EFFECTS[kind]}${lost}${replaces}`;
  }

  return (
    <Sheet title="Add a date" onClose={onClose}>
      <SheetForm label="Add date" onSubmit={submit}>
        <div id="special-form" className="stack">
          <Segmented wide label="Kind" options={KINDS} value={kind} onChange={setKind} />
          <Field
            id="special-date"
            type="date"
            label="Date"
            min={firstDateOf(me)}
            value={date}
            onChange={(event) => setDate(event.target.value)}
            error={isTried ? dateProblem : undefined}
          />
          {kind === "holiday" && (
            <Field
              id="special-name"
              label="Holiday name"
              maxLength={NAME_LENGTH}
              value={name}
              onChange={(event) => setName(event.target.value)}
              error={isTried ? wrongName : undefined}
            />
          )}
          {kind === "timing" && <TimePair idPrefix="special" times={times} onChange={setTimes} />}
          <p className="effect" role="status">
            {effect()}
          </p>
        </div>
      </SheetForm>
    </Sheet>
  );
}
