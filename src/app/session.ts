import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import type { CurrentUser } from "@/application/ports";
import { services } from "@/composition";

/** Who is asking. Every page and every action starts here. */
export const currentUser = cache(async (): Promise<CurrentUser | null> => {
  /* There is nobody to ask for while the app is being built. */
  await connection();
  const { sessions } = await services();
  return sessions.current();
});

/** The first page of a person who is logged in. */
export function startPage(user: CurrentUser): "/new-password" | "/admin" | "/setup" | "/" {
  if (user.mustChangePassword) return "/new-password";
  if (user.role === "admin") return "/admin";
  return user.isSetUp ? "/" : "/setup";
}

/** Someone who is logged in and still has to do this step. Others go to their own first page. */
export async function requireStep(step: "/setup" | "/new-password"): Promise<CurrentUser> {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (startPage(user) !== step) redirect(startPage(user));
  return user;
}

/** A normal user who has finished the setup. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (startPage(user) !== "/") redirect(startPage(user));
  return user;
}

export async function requireAdmin(): Promise<CurrentUser> {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (startPage(user) !== "/admin") redirect(startPage(user));
  return user;
}

/** For the pages of visitors, such as the login page. */
export async function requireVisitor(): Promise<void> {
  const user = await currentUser();
  if (user) redirect(startPage(user));
}
