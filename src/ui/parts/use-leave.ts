"use client";

import { useEffect, useRef } from "react";

/** Runs when the person goes to another page. Next.js keeps the old page, hidden, with its state. */
export function useLeave(onLeave: () => void) {
  const latest = useRef(onLeave);
  useEffect(() => {
    latest.current = onLeave;
  });
  useEffect(() => () => latest.current(), []);
}
