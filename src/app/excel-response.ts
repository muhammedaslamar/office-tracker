import type { Workbook } from "@/application/workbook";
import { services } from "@/composition";

export async function excelResponse(workbook: Workbook): Promise<Response> {
  const { writeWorkbook } = await services();
  const file = await writeWorkbook(workbook);
  return new Response(new Uint8Array(file), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${workbook.fileName}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
