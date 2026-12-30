"use client";

import { MAX_LIMIT } from "@/domain/schedule";
import { Field } from "../parts/field";

export const LIMIT_ERROR = `Enter a whole number from 1 to ${MAX_LIMIT}.`;

/** The typed limit, or null when it is not a whole number in the range. */
export function readLimit(value: string): number | null {
  const minutes = Number(value);
  return /^\d+$/.test(value.trim()) && minutes >= 1 && minutes <= MAX_LIMIT ? minutes : null;
}

export function LimitField({
  id,
  value,
  onChange,
  hint,
  error,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  error?: string;
}) {
  return (
    <Field
      id={id}
      type="number"
      inputMode="numeric"
      min={1}
      max={MAX_LIMIT}
      label="Late minutes allowed each month"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      hint={hint}
      error={error}
    />
  );
}
