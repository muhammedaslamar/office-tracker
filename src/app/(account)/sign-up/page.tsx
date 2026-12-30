import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignUp } from "@/ui/account/sign-up";
import { currentUser, startPage } from "../../session";

export const metadata: Metadata = { title: "Create your account" };
export const instant = false;

export default async function SignUpPage() {
  const user = await currentUser();
  /* Right after sign-up the person is logged in, and this page still shows the recovery code. */
  if (user && startPage(user) !== "/setup") redirect(startPage(user));
  return <SignUp isSignedIn={user !== null} />;
}
