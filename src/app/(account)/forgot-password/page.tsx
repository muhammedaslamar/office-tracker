import type { Metadata } from "next";
import { ForgotPassword } from "@/ui/account/forgot-password";
import { requireVisitor } from "../../session";

export const metadata: Metadata = { title: "Set a new password" };
export const instant = false;

export default async function ForgotPasswordPage() {
  await requireVisitor();
  return <ForgotPassword />;
}
