import type { Metadata } from "next";
import { SettingsScreen } from "@/ui/settings/settings-screen";
import { requireUser } from "../../session";

export const metadata: Metadata = { title: "Settings" };
export const instant = false;

export default async function SettingsPage() {
  const { role } = await requireUser();
  return <SettingsScreen isAdmin={role === "admin"} />;
}
