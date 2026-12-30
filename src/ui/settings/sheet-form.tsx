"use client";

import type { ComponentProps } from "react";
import { Button } from "../parts/button";

/** A form in a sheet with one wide button at the end. */
export function SheetForm({
  label,
  busy,
  children,
  ...props
}: { label: string; busy?: boolean } & ComponentProps<"form">) {
  return (
    <form className="stack" noValidate {...props}>
      {children}
      <div className="sheet-action">
        <Button kind="primary" type="submit" large wide busy={busy}>
          {label}
        </Button>
      </div>
    </form>
  );
}
