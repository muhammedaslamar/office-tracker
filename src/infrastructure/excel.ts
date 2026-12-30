import writeExcel, { type Cell as ExcelCell } from "write-excel-file/node";
import type { Cell, Workbook } from "@/application/workbook";
import { MINUTES_IN_DAY } from "@/domain/local-time";
import { clockTime } from "@/domain/punch-times";

function toExcel(cell: Cell): ExcelCell {
  if (cell === null) return null;
  if (typeof cell === "string") return { type: String, value: cell };
  if (typeof cell === "number") return { type: Number, value: cell };
  if ("date" in cell)
    return { type: Date, value: new Date(`${cell.date}T00:00:00Z`), format: "dd mmm yyyy" };
  /* Excel counts a time as a part of a day, and cannot show one before midnight of the day before. */
  const value = clockTime(cell.time) / MINUTES_IN_DAY;
  return { type: Number, value, format: "h:mm AM/PM" };
}

export async function writeWorkbook({ sheets }: Workbook): Promise<Buffer> {
  return writeExcel(
    sheets.map(({ name, columns, rows }) => ({
      sheet: name,
      columns: columns.map(({ width }) => ({ width })),
      stickyRowsCount: 1,
      data: [
        columns.map(({ label }) => ({ value: label, fontWeight: "bold" as const })),
        ...rows.map((row) => row.map(toExcel)),
      ],
    })),
  ).toBuffer();
}
