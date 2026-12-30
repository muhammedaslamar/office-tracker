import type { Sort } from "../parts/table-head";

type Value = string | number | null | undefined;
/** How to read the value of each column that can be sorted. */
export type Columns<T> = Record<string, (row: T) => Value>;

/** Empty values are always last, and rows that tie keep their given order. */
export function sortRows<T>(rows: T[], sort: Sort, columns: Columns<T>): T[] {
  const read = columns[sort.key];
  const sign = sort.direction === "ascending" ? 1 : -1;
  return rows.toSorted((a, b) => {
    const [x, y] = [read(a), read(b)];
    if (x == null || y == null) return Number(x == null) - Number(y == null);
    if (typeof x === "string") return sign * x.localeCompare(String(y));
    return sign * (x - Number(y));
  });
}

/** The first click on a column of words starts at A, and on a column of numbers at the largest. */
export function changeSort(sort: Sort, key: string, ascendingFirst: string[]): Sort {
  const first = ascendingFirst.includes(key) ? "ascending" : "descending";
  const other = first === "ascending" ? "descending" : "ascending";
  return { key, direction: sort.key === key && sort.direction === first ? other : first };
}
