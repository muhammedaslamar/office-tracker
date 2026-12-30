import type { Metadata } from "next";
import { CalendarScreen } from "@/ui/calendar/calendar-screen";

export const metadata: Metadata = { title: "Calendar" };
export const instant = false;

export default function CalendarPage() {
  return <CalendarScreen />;
}
