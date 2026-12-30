import type { Metadata } from "next";
import { Login } from "@/ui/account/login";
import { requireVisitor } from "../../session";

export const metadata: Metadata = { title: "Log in" };
export const instant = false;

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  await requireVisitor();
  return <Login hasNewPassword={(await searchParams).password === "changed"} />;
}
