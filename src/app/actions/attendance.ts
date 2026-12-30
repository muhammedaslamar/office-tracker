"use server";

import { refresh } from "next/cache";
import * as attendance from "@/application/attendance";
import type { Outcome } from "@/application/change";
import {
  dateInput,
  dayInput,
  leaveInput,
  idInput,
  limitInput,
  savedDayInput,
  specialDayInput,
  weekInput,
} from "@/application/input";
import type { Member, Saved } from "@/application/ports";
import * as schedule from "@/application/schedule";
import { services } from "@/composition";
import type { Now } from "@/domain/day";
import { requireUser } from "../session";

/** People change only their own attendance: the person always comes from the login. */
async function change(decide: (member: Member, now: Now) => Outcome): Promise<Saved> {
  const user = await requireUser();
  const { members } = await services();
  const saved = await members.change(user.id, decide);
  refresh();
  return saved;
}

export async function punchIn(): Promise<Saved> {
  return change(attendance.punchIn);
}

export async function punchOut(): Promise<Saved> {
  return change(attendance.punchOut);
}

export async function saveDay(input: unknown): Promise<Saved> {
  const day = dayInput.parse(input);
  return change((member, now) => attendance.saveDay(member, now, day));
}

export async function markLeave(date: unknown, leave: unknown, was: unknown): Promise<Saved> {
  const [day, size] = [dateInput.parse(date), leaveInput.parse(leave)];
  const saved = savedDayInput.parse(was);
  return change((member, now) => attendance.markLeave(member, now, day, size, saved));
}

export async function removeLeave(date: unknown): Promise<Saved> {
  const day = dateInput.parse(date);
  return change((member, now) => attendance.removeLeave(member, now, day));
}

export async function saveShift(input: unknown): Promise<Saved> {
  const week = weekInput.parse(input);
  return change((member, now) => schedule.saveShift(member, now, week));
}

export async function saveLimit(input: unknown): Promise<Saved> {
  const minutes = limitInput.parse(input);
  return change((member, now) => schedule.saveLimit(member, now, minutes));
}

export async function addSpecialDay(date: unknown, input: unknown): Promise<Saved> {
  const [day, special] = [dateInput.parse(date), specialDayInput.parse(input)];
  return change((member, now) => schedule.addSpecialDay(member, now, day, special));
}

export async function removeSpecialDay(date: unknown): Promise<Saved> {
  const day = dateInput.parse(date);
  return change((member) => schedule.removeSpecialDay(member, day));
}

export async function undo(changeId: unknown): Promise<{ problem?: string }> {
  const user = await requireUser();
  const { members } = await services();
  const result = await members.undo(user.id, idInput.parse(changeId));
  refresh();
  return result;
}
