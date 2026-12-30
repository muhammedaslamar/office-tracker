import type { Metadata } from "next";
import { FirstSetup } from "@/ui/account/first-setup";
import { requireStep } from "../../session";

export const metadata: Metadata = { title: "Set your working hours" };
export const instant = false;

export default async function SetupPage() {
  await requireStep("/setup");
  return <FirstSetup />;
}
