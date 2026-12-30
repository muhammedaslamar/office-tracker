"use client";

import { type Weekday, WEEKDAYS } from "@/domain/calendar-date";
import { WEEKDAY_NAMES } from "@/domain/format";
import { NO_WORKING_DAY } from "@/application/schedule";
import { Switch } from "../parts/choices";
import { classNames } from "../parts/class-names";
import { Field, Input } from "../parts/field";
import { readShift, type TypedTimes } from "./shift-times";
import { findProblem, hasDifferentTimes, setSame, type WeekDraft } from "./week-draft";

interface Props {
  draft: WeekDraft;
  onChange: (draft: WeekDraft) => void;
  /** Someone tried to save without a working day. */
  showNoDay: boolean;
}

/** The weekly shift: one pair of times, or one for each day, and the week-offs. */
export function ShiftEditor({ draft, onChange, showNoDay }: Props) {
  const isDropping = draft.isSame && hasDifferentTimes(draft);
  const hasDay = WEEKDAYS.some((day) => draft.days[day].isOn);
  const changeDay = (day: Weekday, values: Partial<WeekDraft["days"][Weekday]>) =>
    onChange({ ...draft, days: { ...draft.days, [day]: { ...draft.days[day], ...values } } });

  return (
    <div id="shift-editor" className="stack">
      <div>
        <Switch
          id="shift-same"
          className="shift-same"
          isChecked={draft.isSame}
          onChange={(isSame) => onChange(setSame(draft, isSame))}
          describedBy={isDropping ? "shift-dropped" : undefined}
        >
          <span className="strong">Same time for all working days</span>
        </Switch>
        {isDropping && (
          <p className="shift-note" id="shift-dropped">
            Your different times per day are removed when you save.
          </p>
        )}
      </div>
      {draft.isSame && (
        <TimePair
          idPrefix="shift"
          times={draft.all}
          onChange={(all) => onChange({ ...draft, all })}
        />
      )}
      <fieldset>
        <legend className="field__label">Working days</legend>
        <ul className="shift-days">
          {WEEKDAYS.map((day) => (
            <DayRow
              key={day}
              day={day}
              values={draft.days[day]}
              showTimes={!draft.isSame}
              onChange={(values) => changeDay(day, values)}
            />
          ))}
        </ul>
        <p className="problem-text" id="shift-error" role="alert">
          {showNoDay && !hasDay && NO_WORKING_DAY}
        </p>
      </fieldset>
    </div>
  );
}

/** Start and end side by side, with one note under them. */
export function TimePair({
  idPrefix,
  times,
  onChange,
}: {
  idPrefix: string;
  times: TypedTimes;
  onChange: (times: TypedTimes) => void;
}) {
  const read = readShift(times);
  const field = (edge: keyof TypedTimes, label: string) => (
    <Field
      id={`${idPrefix}-${edge}`}
      type="time"
      label={label}
      value={times[edge]}
      onChange={(event) => onChange({ ...times, [edge]: event.target.value })}
      aria-invalid={read.error !== undefined && read.wrong === edge ? true : undefined}
      aria-describedby={`${idPrefix}-note`}
    />
  );
  return (
    <div>
      <div className="day-times">
        {field("start", "Start")}
        {field("end", "End")}
      </div>
      <p className={classNames("shift-note", read.error && "problem-text")} id={`${idPrefix}-note`}>
        {read.error ?? read.note}
      </p>
    </div>
  );
}

function DayRow({
  day,
  values,
  showTimes,
  onChange,
}: {
  day: Weekday;
  values: WeekDraft["days"][Weekday];
  showTimes: boolean;
  onChange: (values: Partial<WeekDraft["days"][Weekday]>) => void;
}) {
  const name = WEEKDAY_NAMES[day];
  const hasTimes = showTimes && values.isOn;
  const read = readShift(values);
  const input = (edge: keyof TypedTimes) => (
    <Input
      type="time"
      id={`shift-${day}-${edge}`}
      aria-label={`${name} ${edge}`}
      aria-describedby={`shift-note-${day}`}
      aria-invalid={read.error !== undefined && read.wrong === edge ? true : undefined}
      value={values[edge]}
      onChange={(event) => onChange({ [edge]: event.target.value })}
    />
  );
  return (
    <li className={classNames("shift-day", !values.isOn && "is-off")}>
      <span className="shift-day__name">{name}</span>
      {hasTimes && (
        <div className="shift-day__times">
          {input("start")}
          <span className="muted">to</span>
          {input("end")}
        </div>
      )}
      <span className="shift-day__state muted">{!values.isOn && "Week off"}</span>
      <Switch
        id={`shift-${day}`}
        label={`${name} is a working day`}
        isChecked={values.isOn}
        onChange={(isOn) => onChange({ isOn })}
        describedBy={day === "mon" ? "shift-error" : undefined}
      />
      <p
        className={classNames("shift-day__note", read.error && "problem-text")}
        id={`shift-note-${day}`}
      >
        {hasTimes && (read.error ?? read.note)}
      </p>
    </li>
  );
}

/** Moves the focus to the field that must be corrected before saving. */
export function focusProblem(draft: WeekDraft) {
  const problem = findProblem(draft);
  const id = !problem
    ? "shift-mon"
    : problem.day === "all"
      ? `shift-${problem.edge}`
      : `shift-${problem.day}-${problem.edge}`;
  document.getElementById(id)?.focus();
}
