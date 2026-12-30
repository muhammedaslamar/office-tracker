import { expect, it, vi } from "vitest";

const write = vi.hoisted(() => vi.fn(() => ({ toBuffer: async () => Buffer.from("") })));
vi.mock("write-excel-file/node", () => ({ default: write }));
import { writeWorkbook } from "./excel";

it("writes times before and after midnight as clock times", async () => {
  const columns = [{ label: "Time", width: 10 }];
  const rows = [[{ time: -10 }], [{ time: 1500 }]];
  await writeWorkbook({ fileName: "a.xlsx", sheets: [{ name: "Days", columns, rows }] });
  const [[[sheet]]] = write.mock.calls as unknown as [[{ data: { value: number }[][] }[]]];
  expect(sheet.data[1][0].value).toBeCloseTo(1430 / 1440);
  expect(sheet.data[2][0].value).toBeCloseTo(60 / 1440);
});
