import type { Metadata } from "next";
import { ReportsScreen } from "@/ui/reports/reports-screen";

export const metadata: Metadata = { title: "Reports" };
export const instant = false;

export default function ReportsPage() {
  return <ReportsScreen />;
}
