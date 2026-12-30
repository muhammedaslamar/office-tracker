"use server";

import { refresh } from "next/cache";
import { findRecords, firstDateOfAll, peopleAt } from "@/application/admin-people";
import { idInput, monthInput, recordFiltersInput } from "@/application/input";
import type { AdminResult } from "@/application/user-admin";
import { services } from "@/composition";
import { addMonths, type IsoMonth, monthOf } from "@/domain/calendar-date";
import { toLocal } from "@/domain/local-time";
import { monthPeriod } from "@/ui/admin/period";
import { requireAdmin } from "../session";

/* The use cases check the role once more, and write every change into the log. */

export async function resetPassword(id: unknown): Promise<AdminResult<{ password: string }>> {
  const admin = await requireAdmin();
  const { userAdmin } = await services();
  return userAdmin.resetPassword(admin, idInput.parse(id));
}

export async function setUserActive(id: unknown, isActive: unknown): Promise<AdminResult> {
  const admin = await requireAdmin();
  const { userAdmin } = await services();
  const result = await userAdmin.setActive(admin, idInput.parse(id), isActive === true);
  refresh();
  return result;
}

export async function deleteUser(id: unknown, typedUsername: unknown): Promise<AdminResult> {
  const admin = await requireAdmin();
  const { userAdmin } = await services();
  const result = await userAdmin.remove(admin, idInput.parse(id), String(typedUsername));
  refresh();
  return result;
}

export async function changeInviteCode(): Promise<{ code: string }> {
  const admin = await requireAdmin();
  const { userAdmin } = await services();
  const code = await userAdmin.changeInviteCode(admin);
  refresh();
  return { code };
}

/** The newest other month that has records for these filters. */
export async function findOtherMonth(
  filters: unknown,
  except: unknown,
): Promise<{ month: IsoMonth; count: number } | null> {
  const admin = await requireAdmin();
  const wanted = recordFiltersInput.parse(filters);
  const skipped = monthInput.nullable().parse(except);
  const { members, clock } = await services();
  const time = clock.now();
  const { date: today } = toLocal(time, admin.timeZone);
  const people = peopleAt(await members.list("2000-01-01", today), time);
  const first = monthOf(
    firstDateOfAll(
      people.map(({ person }) => person),
      today,
    ),
  );
  for (let month = monthOf(today); month >= first; month = addMonths(month, -1)) {
    if (month === skipped) continue;
    const count = findRecords(people, monthPeriod(month), wanted).length;
    if (count) return { month, count };
  }
  return null;
}
