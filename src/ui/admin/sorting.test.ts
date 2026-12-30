import { expect, it } from "vitest";
import { changeSort, sortRows } from "./sorting";

it("keeps empty values last in both directions", () => {
  const rows = [{ late: null }, { late: 5 }, { late: 20 }];
  const sorted = (direction: "ascending" | "descending") =>
    sortRows(rows, { key: "late", direction }, { late: (row) => row.late }).map((row) => row.late);
  expect(sorted("ascending")).toEqual([5, 20, null]);
  expect(sorted("descending")).toEqual([20, 5, null]);
});

it("starts words at A and numbers at the largest", () => {
  const byName = changeSort({ key: "late", direction: "descending" }, "name", ["name"]);
  expect(byName).toEqual({ key: "name", direction: "ascending" });
  expect(changeSort(byName, "name", ["name"]).direction).toBe("descending");
  expect(changeSort(byName, "late", ["name"]).direction).toBe("descending");
});
