import type { Metadata } from "next";
import { services } from "@/composition";
import { toLocal } from "@/domain/local-time";
import { AttendanceScreen } from "@/ui/admin/attendance-screen";
import { readPeriod } from "@/ui/admin/period";
import { requireAdmin } from "../../session";

export const metadata: Metadata = { title: "Attendance" };
export const instant = false;

export default async function AdminAttendancePage({
  searchParams,
}: PageProps<"/admin/attendance">) {
  const admin = await requireAdmin();
  const { members, clock } = await services();
  const time = clock.now();
  const { date: today } = toLocal(time, admin.timeZone);
  const period = readPeriod(await searchParams, today);
  return (
    <AttendanceScreen
      members={await members.list(period.from, period.to)}
      serverTime={time.getTime()}
      today={today}
      period={period}
    />
  );
}
