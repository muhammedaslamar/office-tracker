"use client";

import { type RefObject, useState } from "react";
import { Button } from "./button";

/** Copies the text of an element. When the browser does not allow it, the text gets selected. */
export async function copyText(element: HTMLElement | null): Promise<boolean> {
  if (!element) return false;
  try {
    await navigator.clipboard.writeText(element.textContent ?? "");
    return true;
  } catch {
    getSelection()?.selectAllChildren(element);
    return false;
  }
}

export function CopyButton({ target }: { target: RefObject<HTMLElement | null> }) {
  const [result, setResult] = useState("");
  return (
    <Button
      icon={result ? "check" : "copy"}
      onClick={async () => setResult((await copyText(target.current)) ? "Copied" : "Selected")}
    >
      {result || "Copy"}
    </Button>
  );
}
