"use client";

import { type ReactNode, useEffect, useId, useRef } from "react";
import { useBackStep } from "./back-step";
import { IconButton } from "./button";
import { classNames } from "./class-names";

/**
 * A dialog. Phones get a sheet from the bottom. A panel comes from the right on wider screens.
 * Locked: only its own button closes it, for a code that is shown once.
 */
export function Sheet({
  title,
  subtitle,
  foot,
  panel = false,
  locked = false,
  onClose,
  children,
}: {
  title: string;
  subtitle?: string;
  foot?: ReactNode;
  panel?: boolean;
  locked?: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const titleId = useId();
  useBackStep(onClose, locked);

  useEffect(() => {
    const element = dialog.current;
    const opener = document.activeElement;
    if (!element?.open) element?.showModal();
    if (!element?.querySelector("[data-autofocus]")) heading.current?.focus();
    else element.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    return () => {
      element?.close();
      if (opener instanceof HTMLElement && opener.isConnected)
        opener.focus({ preventScroll: true });
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      className={classNames("sheet", panel && "sheet--panel")}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!locked) onClose();
      }}
      onKeyDown={(event) => {
        if (locked && event.key === "Escape") event.preventDefault();
      }}
      onClick={(event) => {
        if (!locked && event.target === dialog.current) onClose();
      }}
    >
      <div className="sheet__head">
        <div>
          <h1 id={titleId} ref={heading} tabIndex={-1}>
            {title}
          </h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {!locked && <IconButton icon="x" label="Close" onClick={onClose} />}
      </div>
      <div className="sheet__body">{children}</div>
      {foot && <div className="sheet__foot">{foot}</div>}
    </dialog>
  );
}
