import type { Metadata } from "next";
import { services } from "@/composition";
import { addDays } from "@/domain/calendar-date";
import { toLocal } from "@/domain/local-time";
import { TodayScreen } from "@/ui/admin/today-screen";
import { requireAdmin } from "../session";

export const metadata: Metadata = { title: "Today" };
export const instant = false;

/* A layout does not run again for every page, so each admin page checks the role itself. */
export default async function AdminTodayPage() {
  const admin = await requireAdmin();
  const { members, clock } = await services();
  const time = clock.now();
  const { date, minutes } = toLocal(time, admin.timeZone);
  /* Somewhere else it can be yesterday or tomorrow already. */
  const everyone = await members.list(addDays(date, -1), addDays(date, 1));
  return (
    <TodayScreen members={everyone} serverTime={time.getTime()} now={{ today: date, minutes }} />
  );
}
