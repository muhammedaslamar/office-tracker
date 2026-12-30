"use client";

import { type FormEvent, useState } from "react";
import { markLeave, removeLeave } from "@/app/actions/attendance";
import * as rules from "@/application/attendance";
import { addDays } from "@/domain/calendar-date";
import { firstDateOf } from "@/domain/day";
import { formatDate } from "@/domain/format";
import { type Leave, shiftOn } from "@/domain/schedule";
import { useAttendance } from "../attendance/provider";
import { Button } from "../parts/button";
import { type Option, Segmented } from "../parts/choices";
import { classNames } from "../parts/class-names";
import { Field } from "../parts/field";
import { Sheet } from "../parts/sheet";
import { leaveResult } from "./leave-result";

type When = "today" | "tomorrow" | "date";
const WHEN: readonly Option<When>[] = [
  ["today", "Today"],
  ["tomorrow", "Tomorrow"],
  ["date", "Other date"],
];
const SIZES: readonly Option<Leave>[] = [
  ["full", "Full day"],
  ["first", "First half"],
  ["second", "Second half"],
];

export function LeaveSheet({ onClose }: { onClose: () => void }) {
  const { me, now, change } = useAttendance();
  const today = me.entries[now.today];
  const useToday = shiftOn(me.schedule, now.today) !== null && today?.in == null;
  const [when, setWhen] = useState<When>(useToday ? "today" : "tomorrow");
  const [typedDate, setTypedDate] = useState("");
  const [size, setSize] = useState<Leave>((useToday && today?.leave) || "full");

  const date = { today: now.today, tomorrow: addDays(now.today, 1), date: typedDate }[when];
  const { text, canSave, isProblem } = leaveResult(me, now, date, size);

  function save(event: FormEvent) {
    event.preventDefault();
    if (!canSave) return;
    const was = rules.savedDay(me, date);
    const isSaved = change({
      decide: (person, moment) => rules.markLeave(person, moment, date, size),
      send: () => markLeave(date, size, was),
      message: `Leave marked for ${formatDate(date)}`,
    });
    if (isSaved) onClose();
  }
  function remove() {
    const isSaved = change({
      decide: (person, moment) => rules.removeLeave(person, moment, date),
      send: () => removeLeave(date),
      message: `Leave removed for ${formatDate(date)}`,
    });
    if (isSaved) onClose();
  }

  return (
    <Sheet title="Mark leave" onClose={onClose}>
      <form id="leave-form" className="stack" onSubmit={save} noValidate>
        <Segmented wide label="Day" options={WHEN} value={when} onChange={setWhen} />
        {when === "date" && (
          <Field
            id="leave-date"
            type="date"
            label="Date"
            min={firstDateOf(me)}
            value={typedDate}
            onChange={(event) => setTypedDate(event.target.value)}
            autoFocus
          />
        )}
        <Segmented
          wide
          label="How much of the day"
          options={SIZES}
          value={size}
          onChange={setSize}
        />
        <p className={classNames("effect", isProblem && "problem-text")} role="status">
          {text}
        </p>
        <div className="leave-foot sheet-action">
          {me.entries[date]?.leave && <Button onClick={remove}>Remove leave</Button>}
          <Button kind="primary" type="submit" large disabled={!canSave}>
            Mark leave
          </Button>
        </div>
      </form>
    </Sheet>
  );
}
