import type { Day } from "@/domain/day";
import { formatTime } from "@/domain/format";
import { type Minutes, MINUTES_IN_DAY } from "@/domain/local-time";
import { expectedTimes } from "@/domain/schedule";
import { cssVariables } from "./status";

/** One working day. `now` fills the bar up to the current time while the person is still at work. */
export function ShiftLine({ day, now }: { day: Day; now?: Minutes }) {
  if (!day.shift) return null;
  const { start, end } = expectedTimes(day.shift, day.leave);
  const share = (minutes: Minutes) =>
    `${Math.min(100, Math.max(0, ((minutes - start) / (end - start)) * 100))}%`;
  /* A few late minutes still get a part that can be seen. */
  const inAt = day.in == null ? "" : day.late ? `max(${share(day.in)}, 10px)` : share(day.in);
  const until = Math.max(day.out ?? now ?? day.in ?? 0, day.in ?? 0);
  const punches =
    day.in == null
      ? "Not punched in yet"
      : `Punched in at ${formatTime(day.in)}${day.out == null ? "" : `, punched out at ${formatTime(day.out)}`}`;

  return (
    <div
      className="shift-line"
      role="img"
      aria-label={`Shift ${formatTime(start)} to ${formatTime(end)}. ${punches}`}
    >
      <div className="shift-line__track">
        {day.late > 0 && (
          <i className="is-late" style={cssVariables({ "--from": "0%", "--width": inAt })} />
        )}
        {day.in != null && (
          <i
            style={cssVariables({
              "--from": inAt,
              "--width": `max(0px, ${share(until)} - ${inAt})`,
            })}
          />
        )}
      </div>
      {day.in != null && (
        <span className="shift-line__mark" style={cssVariables({ "--at": inAt })} />
      )}
      {day.out != null && (
        <span className="shift-line__mark" style={cssVariables({ "--at": share(day.out) })} />
      )}
      <div className="shift-line__ends">
        <span>Starts {formatTime(start)}</span>
        <span>
          Ends {formatTime(end)}
          {end > MINUTES_IN_DAY && ", next day"}
        </span>
      </div>
    </div>
  );
}
