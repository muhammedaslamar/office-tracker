import type { Day } from "@/domain/day";
import { formatDate, formatShortDate } from "@/domain/format";
import { classNames } from "../parts/class-names";
import { cssVariables } from "../parts/status";

const LABELS_IN_A_ROW = 20;

/** One bar for each day, all on the same scale from zero. */
export function LateChart({ days }: { days: Day[] }) {
  const top = Math.max(0, ...days.map((day) => day.late));
  if (!top) return null;
  const gap = Math.ceil(days.length / LABELS_IN_A_ROW);
  const step = Math.ceil(days.length / (days.length > 31 ? 4 : 5));
  /* Numbers would overlap, so only the highest bar of its neighbours gets one. */
  const isPeak = (day: Day, index: number) =>
    days
      .slice(Math.max(0, index - gap + 1), index + gap)
      .every((other) => other === day || other.late < day.late);
  const label = days
    .filter((day) => day.late)
    .map((day) => {
      const cut = day.status === "cut" ? " (half-day cut)" : "";
      return `${formatShortDate(day.date)} ${day.late}${cut}`;
    })
    .join(", ");

  return (
    <section className="card card__body" aria-labelledby="chart-title">
      <h2 id="chart-title">Late minutes per day</h2>
      <div className="chart" role="img" aria-label={`Late minutes: ${label}`}>
        {days.map((day, index) => (
          <span key={day.date} className="chart__day">
            {day.late > 0 && (
              <Bar day={day} share={day.late / top} hasNumber={isPeak(day, index)} />
            )}
            {index % step === 0 && <small>{shortLabel(day)}</small>}
          </span>
        ))}
      </div>
    </section>
  );
}

/** "12 Jun" */
const shortLabel = ({ date }: Day) => {
  const [day, month] = formatShortDate(date).split(" ");
  return `${day} ${month.slice(0, 3)}`;
};

function Bar({ day, share, hasNumber }: { day: Day; share: number; hasNumber: boolean }) {
  const isCut = day.status === "cut";
  return (
    <>
      <span
        className={classNames("chart__bar", isCut && "is-cut")}
        style={cssVariables({ "--share": share })}
      >
        {(isCut || hasNumber) && (
          <b>
            {isCut && "Cut, "}
            {day.late}
          </b>
        )}
      </span>
      <span className="chart__tip">
        {formatDate(day.date)}: {day.late} min late{isCut && ", half-day cut"}
      </span>
    </>
  );
}
