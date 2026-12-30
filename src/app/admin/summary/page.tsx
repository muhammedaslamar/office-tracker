import type { Metadata } from "next";
import { services } from "@/composition";
import { monthOf } from "@/domain/calendar-date";
import { toLocal } from "@/domain/local-time";
import { readPeriod } from "@/ui/admin/period";
import { SummaryScreen } from "@/ui/admin/summary-screen";
import { requireAdmin } from "../../session";

export const metadata: Metadata = { title: "Summary" };
export const instant = false;

export default async function AdminSummaryPage({ searchParams }: PageProps<"/admin/summary">) {
  const admin = await requireAdmin();
  const { members, clock } = await services();
  const time = clock.now();
  const { date: today } = toLocal(time, admin.timeZone);
  const { from, to } = readPeriod(await searchParams, today);
  return (
    <SummaryScreen
      members={await members.list(from, to)}
      serverTime={time.getTime()}
      today={today}
      month={monthOf(to)}
    />
  );
}
