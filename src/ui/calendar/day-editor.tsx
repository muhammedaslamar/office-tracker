"use client";

import { saveDay } from "@/app/actions/attendance";
import * as rules from "@/application/attendance";
import { type Day, type Entry, firstDateOf, type Person } from "@/domain/day";
import { formatDate, formatShortDate } from "@/domain/format";
import type { HalfDayCut } from "@/domain/half-day-cuts";
import { MINUTES_IN_DAY } from "@/domain/local-time";
import type { Leave } from "@/domain/schedule";
import { useAttendance } from "../attendance/provider";
import { Button } from "../parts/button";
import { type Option, Segmented } from "../parts/choices";
import { Field } from "../parts/field";
import { CutReason } from "../parts/notice";
import { ShiftLine } from "../parts/shift-line";
import { DayStatusMark } from "../parts/status";
import { useIsWide } from "../parts/use-is-wide";
import { type DayDraft, previewDay, savedDay, toDayInput } from "./day-draft";
import { leaveEffect } from "./leave-effect";

const LEAVE_OPTIONS: readonly Option<Leave | "none">[] = [
  ["none", "No leave"],
  ["full", "Full day"],
  ["first", "First half"],
  ["second", "Second half"],
];

/** Days that take no input explain themselves in one line. */
function closedText(person: Person, day: Day, today: string): string {
  const special = person.schedule.specialDays[day.date];
  const first = firstDateOf(person);
  if (day.date < first) return `Your attendance starts on ${formatShortDate(first)}.`;
  if (special?.kind === "holiday") return `${special.name}. No punches needed.`;
  if (day.date > today && !day.shift) return "No punches needed.";
  return "";
}

function timeNotes(day: Day) {
  if (!day.shift) return { in: "", out: "" };
  const nextDay = day.out != null && day.out >= MINUTES_IN_DAY ? "Next day. " : "";
  return {
    in: day.in == null ? "" : day.late ? `${day.late} min late` : "On time",
    out:
      day.out == null
        ? ""
        : nextDay + (day.early ? `Left ${day.early} min early` : "Full time done"),
  };
}

/** Punch times and leave of one day, with the result while typing. */
export function DayEditor({
  draft,
  onChange,
  onSaved,
  focusOn,
}: {
  draft: DayDraft;
  onChange: (draft: DayDraft) => void;
  onSaved: () => void;
  focusOn?: "in" | "out";
}) {
  const { me, now, change } = useAttendance();
  const isWide = useIsWide();
  const { date } = draft;
  const { day, cut, problems, canSave } = previewDay(me, now, draft);
  const saved: Entry = me.entries[date] ?? {};

  const closed = closedText(me, day, now.today);
  if (closed)
    return (
      <>
        <DaySummary day={day} />
        <p>{closed}</p>
      </>
    );

  function save(day: rules.DayInput, message: string, short: string) {
    const input = { ...day, was: savedDay(me, date) };
    const isSaved = change({
      decide: (person, moment) => rules.saveDay(person, moment, input),
      send: () => saveDay(input),
      message,
      short,
      focusAfter: "#panel-title",
    });
    if (isSaved) onSaved();
  }

  const notes = timeNotes(day);
  const timeField = (key: "in" | "out", label: string) => (
    <Field
      id={`day-${key}`}
      type="time"
      label={label}
      value={draft[key]}
      onChange={(event) => onChange({ ...draft, [key]: event.target.value })}
      hint={notes[key] || " "}
      error={problems[key]}
      data-autofocus={focusOn === key || undefined}
    />
  );
  const hasPunch = saved.in != null || saved.out != null;

  return (
    <form
      className="stack"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (canSave) save(toDayInput(draft), `${formatDate(date)} saved`, "Saved");
      }}
    >
      <LiveDay
        day={day}
        cut={cut}
        now={date === now.today && day.in != null ? now.minutes : undefined}
      />
      {date <= now.today && draft.leave !== "full" && (
        <div className="day-times">
          {timeField("in", "Punch in")}
          {timeField("out", "Punch out")}
        </div>
      )}
      {day.shift && (
        <div className="field">
          <span className="field__label">Leave</span>
          <div className="day-leave">
            <Segmented
              wide
              label="Leave"
              options={LEAVE_OPTIONS}
              value={draft.leave}
              onChange={(leave) => onChange({ ...draft, leave })}
            />
          </div>
          {draft.leave !== "none" && (
            <p className="effect">
              {leaveEffect(draft.leave, day.shift)}
              {draft.leave === "full" && saved.in != null && " The punch times are removed."}
            </p>
          )}
        </div>
      )}
      <div className="day-foot sheet-action">
        <Button kind="primary" type="submit" large={!isWide} disabled={!canSave}>
          Save
        </Button>
        {(hasPunch || saved.leave) && (
          <Button
            kind="text"
            onClick={() => save({ date }, `${formatDate(date)} cleared`, "Cleared")}
          >
            Clear this day
          </Button>
        )}
      </div>
    </form>
  );
}

function DaySummary({ day }: { day: Day }) {
  return (
    <p className="day-summary">
      <DayStatusMark day={day} />
      {day.status === "cut" && <span>, {day.late} min late</span>}
      {day.edited && <span className="muted">, edited {formatShortDate(day.edited)}</span>}
    </p>
  );
}

function LiveDay({ day, cut, now }: { day: Day; cut?: HalfDayCut; now?: number }) {
  return (
    <div className="stack">
      <DaySummary day={day} />
      {day.leave !== "full" && <ShiftLine day={day} now={now} />}
      {cut && <CutReason cut={cut} />}
    </div>
  );
}
