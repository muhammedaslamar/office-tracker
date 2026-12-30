"use client";

import type { ReactNode } from "react";
import { Icon } from "./icon";

export interface Sort<K extends string = string> {
  key: K;
  direction: "ascending" | "descending";
}
export interface Column {
  key: string;
  label: ReactNode;
  isNumber?: boolean;
  canSort?: boolean;
}

export function TableHead({
  columns,
  sort,
  onSort,
}: {
  columns: Column[];
  sort?: Sort;
  onSort?: (key: string) => void;
}) {
  return (
    <thead>
      <tr>
        {columns.map(({ key, label, isNumber, canSort }) => {
          const direction = sort?.key === key ? sort.direction : undefined;
          const icon = !direction
            ? "chevrons-up-down"
            : direction === "ascending"
              ? "arrow-up"
              : "arrow-down";
          return (
            <th
              key={key}
              scope="col"
              className={isNumber ? "is-number" : undefined}
              aria-sort={direction}
            >
              {canSort && onSort ? (
                <button type="button" onClick={() => onSort(key)}>
                  {label}
                  <Icon name={icon} small />
                </button>
              ) : (
                label
              )}
            </th>
          );
        })}
      </tr>
    </thead>
  );
}
