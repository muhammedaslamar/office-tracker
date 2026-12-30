import type { NextRequest } from "next/server";
import { rangeInput } from "@/application/input";
import { personWorkbook } from "@/application/workbook";
import { services } from "@/composition";
import { toLocal } from "@/domain/local-time";
import { findWorkDate } from "@/domain/work-date";
import { requireUser } from "../../../session";
import { excelResponse } from "../../../excel-response";

/** The report of the person who is logged in, as an Excel file. */
export async function GET(request: NextRequest): Promise<Response> {
  const user = await requireUser();
  const range = rangeInput.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!range.success) return new Response("Choose other dates.", { status: 400 });
  const { members, clock } = await services();
  const me = await members.find(user.id);
  if (!me) return new Response("This account was not found.", { status: 404 });
  const now = findWorkDate(me, toLocal(clock.now(), me.timeZone));
  return excelResponse(personWorkbook(me, range.data, now, "Office Tracker"));
}
