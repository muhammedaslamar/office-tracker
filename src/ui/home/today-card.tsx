"use client";

import { useRef } from "react";
import { punchIn, punchOut } from "@/app/actions/attendance";
import * as rules from "@/application/attendance";
import type { Change } from "@/application/change";
import type { Day, Now } from "@/domain/day";
import { LEAVE_LABELS } from "@/domain/day-label";
import { dayLabel } from "@/domain/day-label";
import { formatDuration, formatTime } from "@/domain/format";
import type { Minutes } from "@/domain/local-time";
import { expectedTimes } from "@/domain/schedule";
import { useAttendance } from "../attendance/provider";
import { useDayEditor } from "../calendar/day-editor-sheet";
import { leaveEffect } from "../calendar/leave-effect";
import { Button } from "../parts/button";
import { Icon } from "../parts/icon";
import { ShiftLine } from "../parts/shift-line";

/** A double tap on "Punch in" would land on "Punch out", which takes its place. */
const DOUBLE_TAP = 2_000;
const VERY_EARLY = 120;

interface TodayState {
  mark: "in" | "off" | "done";
  title: string;
  note: string;
  isLate?: boolean;
}

function stateOf(day: Day, now: Now): TodayState {
  const lateness = day.late
    ? { note: `${day.late} min late`, isLate: true }
    : { note: day.shift ? "On time" : "Day off" };
  if (day.status === "off" || day.status === "holiday")
    return { mark: "off", title: dayLabel(day), note: "No punches needed" };
  if (day.leave === "full") return { mark: "off", title: "On leave today", note: "" };
  if (day.out != null) return { mark: "done", title: "Day finished", ...lateness };
  if (day.in != null) return { mark: "in", title: "Punched in", ...lateness };
  if (!day.shift) return { mark: "off", title: dayLabel(day), note: "" };
  const wait = now.minutes - expectedTimes(day.shift, day.leave).start;
  if (wait < 0)
    return { mark: "off", title: "Shift not started", note: `Starts in ${formatDuration(-wait)}` };
  return {
    mark: "off",
    title: "Not punched in",
    note: `Shift started ${wait ? `${formatDuration(wait)} ago` : "now"}`,
    isLate: true,
  };
}

export function TodayCard({ day, onLeave }: { day: Day; onLeave: () => void }) {
  const { now } = useAttendance();
  const { mark, title, note, isLate } = stateOf(day, now);
  const isWorking = day.leave !== "full" && !["off", "holiday"].includes(day.status);
  return (
    <section className="card card__body today" aria-label="Today">
      <div className="row">
        <h2 className={`mark mark--${mark}`}>
          {mark === "done" && <Icon name="check" small />}
          {title}
        </h2>
        {note && <span className={isLate ? "late-text" : "muted"}>{note}</span>}
      </div>
      {isWorking && (
        <>
          <ShiftLine day={day} now={day.in == null ? undefined : now.minutes} />
          {day.leave && day.shift && (
            <p className="muted">
              {LEAVE_LABELS[day.leave]}. {leaveEffect(day.leave, day.shift)}
            </p>
          )}
          <Punches day={day} />
        </>
      )}
      {day.status === "leave" && day.leave === "full" && (
        <div>
          <Button onClick={onLeave}>Change leave</Button>
        </div>
      )}
    </section>
  );
}

/** What the server saved, which can be a minute later than the time on screen. */
const savedTime = (change: Change, key: "in" | "out") =>
  change.kind === "entry" ? formatTime(change.entry?.[key] ?? 0) : "";

function Punches({ day }: { day: Day }) {
  const { now, change, isSaving } = useAttendance();
  const { openDay } = useDayEditor();
  const punchedInAt = useRef(-Infinity);

  function goIn() {
    const start = day.shift ? expectedTimes(day.shift, day.leave).start : now.minutes;
    const early = start - now.minutes;
    const note = early > VERY_EARLY ? `, ${formatDuration(early)} before your shift` : "";
    punchedInAt.current = performance.now();
    change({
      decide: rules.punchIn,
      send: punchIn,
      message: (saved) => `Punched in at ${savedTime(saved, "in")}${note}`,
      isPunch: true,
    });
  }
  function goOut() {
    if (performance.now() - punchedInAt.current < DOUBLE_TAP) return;
    change({
      decide: rules.punchOut,
      send: punchOut,
      message: (saved) => `Punched out at ${savedTime(saved, "out")}`,
      isPunch: true,
      focusAfter: "[data-time=out]",
    });
  }

  return (
    <div className="today__act">
      <div className="times">
        <TimeButton label="Punch in" time={day.in} name="in" onOpen={openDay} date={day.date} />
        <TimeButton label="Punch out" time={day.out} name="out" onOpen={openDay} date={day.date} />
      </div>
      {day.out == null && (
        <Button kind="primary" large wide busy={isSaving} onClick={day.in == null ? goIn : goOut}>
          {day.in == null ? "Punch in" : "Punch out"}
        </Button>
      )}
    </div>
  );
}

function TimeButton({
  label,
  time,
  name,
  date,
  onOpen,
}: {
  label: string;
  time?: Minutes;
  name: "in" | "out";
  date: string;
  onOpen: (date: string, focusOn: "in" | "out") => void;
}) {
  return (
    <button type="button" className="time" data-time={name} onClick={() => onOpen(date, name)}>
      <span>
        <small>{label}</small>
        {time == null ? <b className="is-empty">Not yet</b> : <b>{formatTime(time)}</b>}
      </span>
      {time != null && <Icon name="pencil" small />}
    </button>
  );
}
