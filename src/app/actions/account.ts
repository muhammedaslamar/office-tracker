"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import type { FormResult } from "@/application/accounts";
import { limitInput, weekInput } from "@/application/input";
import { firstLimit, firstShift } from "@/application/schedule";
import { services } from "@/composition";
import type { Week } from "@/domain/schedule";
import { requireStep, requireUser } from "../session";

/** The network address of the visitor. The host sets this header and does not trust the visitor's own. */
async function address(): Promise<string> {
  const values = await headers();
  return values.get("x-forwarded-for")?.split(",")[0].trim() || "local";
}

export async function signUp(input: unknown): Promise<FormResult<{ recoveryCode: string }>> {
  const { accounts } = await services();
  return accounts.signUp(input, await address());
}

export async function logIn(input: unknown): Promise<FormResult> {
  const { accounts } = await services();
  const result = await accounts.logIn(input, await address());
  if (result.errors) return result;
  redirect("/");
}

export async function logOut(): Promise<void> {
  const { sessions } = await services();
  await sessions.logOut();
  redirect("/login");
}

/** Keeps people logged in while they use the app. */
export async function renewLogin(): Promise<void> {
  const { sessions } = await services();
  await sessions.renew();
}

export async function recover(input: unknown): Promise<FormResult<{ recoveryCode: string }>> {
  const { accounts } = await services();
  return accounts.recover(input, await address());
}

export async function finishSetup(input: { week: Week; limit: number }): Promise<void> {
  const user = await requireStep("/setup");
  const week = weekInput.parse(input.week);
  const limit = limitInput.parse(input.limit);
  const { members, store } = await services();
  const shift = await members.change(user.id, (member) => firstShift(member, week));
  if (shift.problem !== undefined) throw new Error(shift.problem);
  await members.change(user.id, (member) => firstLimit(member, limit));
  await store.finishSetup(user.id);
  redirect("/");
}

export async function replaceTemporaryPassword(
  password: unknown,
): Promise<FormResult<{ recoveryCode: string }>> {
  const user = await requireStep("/new-password");
  const { accounts } = await services();
  return accounts.replaceTemporaryPassword(user, password);
}

export async function changePassword(input: unknown): Promise<FormResult> {
  const user = await requireUser();
  const { accounts } = await services();
  return accounts.changePassword(user, input);
}

export async function makeRecoveryCode(
  currentPassword: unknown,
): Promise<FormResult<{ recoveryCode: string }>> {
  const user = await requireUser();
  const { accounts } = await services();
  return accounts.makeRecoveryCode(user, currentPassword);
}

export async function rename(input: unknown): Promise<FormResult> {
  const user = await requireUser();
  const { accounts } = await services();
  const result = await accounts.rename(user, input);
  if (!result.errors) refresh();
  return result;
}
