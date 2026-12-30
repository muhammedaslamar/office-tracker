"use client";

import { type KeyboardEvent, useCallback, useEffect, useRef, useState } from "react";
import { IconButton } from "./button";
import { Icon, type IconName } from "./icon";

export interface MenuItem {
  label: string;
  icon: IconName;
  isDanger?: boolean;
  run: () => void;
}

const GAP = 4;

/** iPhones know popovers since iOS 17. Before that, the menu opens and closes with `data-open`. */
const hasPopover = () => "showPopover" in HTMLElement.prototype;

/** A button with three dots that opens a small menu. */
export function MenuButton({ label, items }: { label: string; items: MenuItem[] }) {
  const button = useRef<HTMLSpanElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [isOpen, setOpen] = useState(false);

  function show(element: HTMLElement) {
    if (hasPopover()) return element.showPopover();
    element.dataset.open = "";
    setOpen(true);
  }

  const close = useCallback(() => {
    if (hasPopover()) return menu.current?.hidePopover();
    delete menu.current?.dataset.open;
    setOpen(false);
    button.current?.querySelector("button")?.focus();
  }, []);

  /* A popover closes by itself after a tap outside. */
  useEffect(() => {
    if (!isOpen || hasPopover()) return;
    const onPress = (event: Event) => {
      /* The button closes the menu itself. */
      const parts = [menu.current, button.current];
      if (!parts.some((part) => part?.contains(event.target as Node))) close();
    };
    addEventListener("pointerdown", onPress);
    return () => removeEventListener("pointerdown", onPress);
  }, [isOpen, close]);

  function open() {
    const element = menu.current;
    const anchor = button.current?.firstElementChild;
    if (isOpen && !hasPopover()) return close();
    if (!element || !anchor || isOpen) return;
    show(element);
    const box = anchor.getBoundingClientRect();
    const fits = box.bottom + element.offsetHeight + 2 * GAP < innerHeight;
    element.style.top = `${fits ? box.bottom + GAP : box.top - element.offsetHeight - GAP}px`;
    element.style.left = `${Math.max(2 * GAP, box.right - element.offsetWidth)}px`;
    element.querySelector("button")?.focus();
  }

  function moveFocus(event: KeyboardEvent) {
    if (event.key === "Tab" || (event.key === "Escape" && !hasPopover())) return close();
    const buttons = [...(menu.current?.querySelectorAll("button") ?? [])];
    const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
    const next = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: -1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    buttons.at(next % buttons.length)?.focus();
  }

  return (
    /* A row around this button opens as a whole. A click here must not reach it. */
    <span ref={button} style={{ display: "contents" }} onClick={(event) => event.stopPropagation()}>
      <IconButton
        icon="ellipsis"
        label={label}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={open}
      />
      <div
        ref={menu}
        className="menu"
        popover="auto"
        role="menu"
        onKeyDown={moveFocus}
        onToggle={(event) => setOpen(event.newState === "open")}
      >
        {items.map((item) => (
          <button
            key={item.label}
            type="button"
            role="menuitem"
            className={item.isDanger ? "is-danger" : undefined}
            onClick={() => {
              close();
              item.run();
            }}
          >
            <Icon name={item.icon} small />
            {item.label}
          </button>
        ))}
      </div>
    </span>
  );
}
