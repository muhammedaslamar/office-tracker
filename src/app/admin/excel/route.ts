import type { NextRequest } from "next/server";
import { peopleAt, recordsFile, summaryFile } from "@/application/admin-people";
import { adminFileInput } from "@/application/input";
import { personWorkbook } from "@/application/workbook";
import { services } from "@/composition";
import { firstDayOf, lastDayOf } from "@/domain/calendar-date";
import { workDateAt } from "@/domain/work-date";
import { excelResponse } from "../../excel-response";
import { requireAdmin } from "../../session";

/** The Excel files of the admin pages, with the same filters as on screen. */
export async function POST(request: NextRequest): Promise<Response> {
  await requireAdmin();
  const input = adminFileInput.safeParse(await request.json().catch(() => null));
  if (!input.success) return new Response("This report is not known.", { status: 400 });
  const wanted = input.data;
  const { members, clock } = await services();
  const time = clock.now();

  if (wanted.report === "person") {
    const member = await members.find(wanted.id);
    if (!member) return new Response("This person was not found.", { status: 404 });
    return excelResponse(personWorkbook(member, wanted, workDateAt(member, time), member.name));
  }
  if (wanted.report === "summary") {
    const { month, query } = wanted;
    const list = await members.list(firstDayOf(month), lastDayOf(month));
    return excelResponse(summaryFile(peopleAt(list, time), month, query));
  }
  const list = await members.list(wanted.from, wanted.to);
  return excelResponse(recordsFile(peopleAt(list, time), wanted, wanted));
}
