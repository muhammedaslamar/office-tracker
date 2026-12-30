"use client";

import type { ReactNode } from "react";
import { classNames } from "./class-names";
import { Icon } from "./icon";

export type Option<T extends string = string> = readonly [value: T, label: string, count?: number];

interface ChoiceProps<T extends string> {
  label: string;
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
}

export function Select<T extends string>({
  id,
  label,
  options,
  value,
  onChange,
  hideLabel = false,
}: ChoiceProps<T> & { id: string; hideLabel?: boolean }) {
  return (
    <div className="field">
      <label className={hideLabel ? "sr-only" : "field__label"} htmlFor={id}>
        {label}
      </label>
      <select
        className="input"
        id={id}
        name={id}
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
      >
        {options.map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
    </div>
  );
}

export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  wide = false,
}: ChoiceProps<T> & { wide?: boolean }) {
  return (
    <div
      className={classNames("segmented", wide && "segmented--wide")}
      role="group"
      aria-label={label}
    >
      {options.map(([key, text, count]) => (
        <button key={key} type="button" aria-pressed={key === value} onClick={() => onChange(key)}>
          {text}
          {count != null && <span className="muted">{count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Search({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="search">
      <Icon name="search" small />
      <label className="sr-only" htmlFor={id}>
        {label}
      </label>
      <input
        className="input"
        id={id}
        type="search"
        placeholder={label}
        autoComplete="off"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

interface CheckProps {
  id: string;
  isChecked: boolean;
  onChange: (isChecked: boolean) => void;
}

export function Checkbox({
  id,
  isChecked,
  onChange,
  children,
}: CheckProps & { children: ReactNode }) {
  return (
    <label className="check">
      <input
        type="checkbox"
        id={id}
        checked={isChecked}
        onChange={(event) => onChange(event.target.checked)}
      />
      {children}
    </label>
  );
}

/** With children the text is beside the switch. Without them, give a label for screen readers. */
export function Switch({
  id,
  isChecked,
  onChange,
  label,
  className,
  describedBy,
  children,
}: CheckProps & {
  label?: string;
  className?: string;
  describedBy?: string;
  children?: ReactNode;
}) {
  return (
    <label className={classNames("switch", className)}>
      <input
        type="checkbox"
        role="switch"
        id={id}
        aria-label={label}
        aria-describedby={describedBy}
        checked={isChecked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <i />
      {children}
    </label>
  );
}
