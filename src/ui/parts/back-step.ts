"use client";

import { useEffect, useRef } from "react";

/*
 * Back closes an open sheet first, as phone users expect. An open sheet adds one step to the browser
 * history. Closing it another way takes that step away again.
 */
let step: { address: string } | null = null;
let isSteppingBack = false;
const openSheets = new Set<{ onBack: () => void; isLocked: boolean }>();

function addStep() {
  if (step || isSteppingBack) return;
  step = { address: location.href };
  history.pushState(null, "");
}

function removeStep() {
  if (openSheets.size || !step) return;
  /* When a link in the sheet opened another page, that page took the step. */
  const isSamePage = step.address === location.href;
  step = null;
  if (!isSamePage) return;
  isSteppingBack = true;
  history.back();
}

function handleBack() {
  if (isSteppingBack) {
    isSteppingBack = false;
    /* A sheet that opened meanwhile gets its own step. */
    if (openSheets.size) addStep();
    return;
  }
  /* Also without a sheet: a fast Back can come before removeStep, which must not go back once more. */
  step = null;
  const sheet = [...openSheets].at(-1);
  if (!sheet) return;
  if (sheet.isLocked) addStep();
  else sheet.onBack();
}

export function useBackStep(onBack: () => void, isLocked: boolean) {
  const latest = useRef(onBack);
  useEffect(() => {
    latest.current = onBack;
  });
  useEffect(() => {
    const sheet = { onBack: () => latest.current(), isLocked };
    if (!openSheets.size) addEventListener("popstate", handleBack);
    openSheets.add(sheet);
    addStep();
    return () => {
      openSheets.delete(sheet);
      /* Waits a moment, because another sheet can take the place of this one. */
      setTimeout(removeStep);
    };
  }, [isLocked]);
}
