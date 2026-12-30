"use client";

import { type ComponentProps, type ReactNode, useState } from "react";
import { formatDateWithYear, formatTime, fromTimeInput } from "@/domain/format";
import { isIsoDate } from "@/domain/calendar-date";
import { IconButton } from "./button";
import { classNames } from "./class-names";

type InputProps = ComponentProps<"input">;

/** Browsers show times and dates in the format of the device. This shows ours until the field is in use. */
function pickerText(type: string, value: string): string {
  if (type === "time") {
    const minutes = fromTimeInput(value);
    return minutes == null ? "" : formatTime(minutes);
  }
  if (!isIsoDate(value)) return "";
  const [day, month, year] = formatDateWithYear(value).split(" ");
  return `${day} ${month.slice(0, 3)} ${year}`;
}

export function Input({ type = "text", ...props }: InputProps) {
  const input = <input className="input" type={type} autoComplete="off" {...props} />;
  if (type !== "time" && type !== "date") return input;
  return (
    <span className="picker" data-text={pickerText(type, String(props.value ?? ""))}>
      {input}
    </span>
  );
}

export interface FieldProps extends InputProps {
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
}

export function Field({ id, label, hint, error, ...props }: FieldProps) {
  return (
    <div className={classNames("field", error && "field--error")}>
      <label className="field__label" htmlFor={id}>
        {label}
      </label>
      <Input
        id={id}
        name={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={`${id}-hint ${id}-error`}
        {...props}
      />
      <p className="field__hint" id={`${id}-hint`} hidden={!hint}>
        {hint}
      </p>
      <p className="field__error" id={`${id}-error`} role="alert">
        {error}
      </p>
    </div>
  );
}

export function PasswordField({ label, ...props }: FieldProps & { label: string }) {
  const [isShown, setShown] = useState(false);
  return (
    <div className="password">
      <Field
        label={label}
        autoComplete="new-password"
        {...props}
        type={isShown ? "text" : "password"}
      />
      <IconButton
        icon={isShown ? "eye-off" : "eye"}
        label={`${isShown ? "Hide" : "Show"} ${label.toLowerCase()}`}
        onClick={() => setShown(!isShown)}
      />
    </div>
  );
}
