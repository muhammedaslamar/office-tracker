import type { Metadata } from "next";
import { NewPassword } from "@/ui/account/new-password";
import { redirect } from "next/navigation";
import { currentUser } from "../../session";

export const metadata: Metadata = { title: "Set your own password" };
export const instant = false;

export default async function NewPasswordPage() {
  const user = await currentUser();
  if (!user) redirect("/login");
  /* Right after the change this page still shows the new recovery code. */
  return <NewPassword isDone={!user.mustChangePassword} />;
}
