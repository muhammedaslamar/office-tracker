"use client";

import { type FormEvent, useState } from "react";
import { saveLimit, saveShift } from "@/app/actions/attendance";
import { applyChange } from "@/application/change";
import * as rules from "@/application/schedule";
import { type IsoMonth, monthOf } from "@/domain/calendar-date";
import type { Now, Person } from "@/domain/day";
import { formatDate, monthWord, plural } from "@/domain/format";
import { limitFor } from "@/domain/schedule";
import { summarizeMonth } from "@/domain/summary";
import { firstOpenDate } from "@/domain/work-date";
import { useAttendance } from "../attendance/provider";
import { Sheet } from "../parts/sheet";
import { LIMIT_ERROR, LimitField, readLimit } from "./limit-field";
import { SheetForm } from "./sheet-form";
import { focusProblem, ShiftEditor } from "./shift-editor";
import { draftOf, readWeek } from "./week-draft";

export function ShiftSheet({ onClose }: { onClose: () => void }) {
  const { me, change } = useAttendance();
  const [draft, setDraft] = useState(() => draftOf(me.schedule.shifts.at(-1)!.week));
  const [isTried, setTried] = useState(false);

  function submit(event: FormEvent) {
    event.preventDefault();
    setTried(true);
    const week = readWeek(draft);
    if (!week) return focusProblem(draft);
    const isSaved = change({
      decide: (person, now) => rules.saveShift(person, now, week),
      send: () => saveShift(week),
      message: "Shift saved, from today",
    });
    if (isSaved) onClose();
  }

  return (
    <Sheet
      title="Shift"
      subtitle="Applies from today. Older reports stay the same."
      onClose={onClose}
    >
      <SheetForm label="Save shift" onSubmit={submit}>
        <ShiftEditor draft={draft} onChange={setDraft} showNoDay={isTried} />
      </SheetForm>
    </Sheet>
  );
}

/** Says what the typed limit does to this month before it is saved. */
function limitEffect(me: Person, now: Now, month: IsoMonth, minutes: number): string {
  const outcome = rules.saveLimit(me, now, minutes);
  if (outcome.problem !== undefined) return "";
  const old = summarizeMonth(me, month, now).cuts.map((cut) => cut.date);
  const { cuts, left } = summarizeMonth(applyChange(me, outcome.change), month, now);
  const days = cuts.filter((cut) => !old.includes(cut.date)).map((cut) => formatDate(cut.date));
  const list = [days.slice(0, -1).join(", "), days.at(-1)].filter(Boolean).join(" and ");
  const makes = days.length
    ? `This makes ${list} ${days.length === 1 ? "a half-day salary cut" : "half-day salary cuts"}. `
    : "";
  return `${makes}You will have ${plural(left, "minute")} left.`;
}

export function LimitSheet({ onClose }: { onClose: () => void }) {
  const { me, now, change } = useAttendance();
  const month = monthOf(firstOpenDate(now));
  const [value, setValue] = useState(String(limitFor(me.schedule, month)));
  const [isTried, setTried] = useState(false);
  const minutes = readLimit(value);

  function submit(event: FormEvent) {
    event.preventDefault();
    setTried(true);
    if (minutes === null) return document.getElementById("limit-minutes")?.focus();
    const isSaved = change({
      decide: (person, moment) => rules.saveLimit(person, moment, minutes),
      send: () => saveLimit(minutes),
      message: `Limit is now ${minutes} minutes a month`,
    });
    if (isSaved) onClose();
  }

  return (
    <Sheet
      title="Monthly late limit"
      subtitle={`Applies from ${monthWord(month)}. Older reports stay the same.`}
      onClose={onClose}
    >
      <SheetForm label="Save limit" onSubmit={submit}>
        <LimitField
          id="limit-minutes"
          value={value}
          onChange={setValue}
          error={isTried && minutes === null ? LIMIT_ERROR : undefined}
        />
        <p className="effect" role="status">
          {minutes !== null && limitEffect(me, now, month, minutes)}
        </p>
      </SheetForm>
    </Sheet>
  );
}
