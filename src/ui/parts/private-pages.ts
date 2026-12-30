"use client";

import { useEffect, useLayoutEffect } from "react";

/*
 * Next.js keeps old pages in the document, hidden. After a log out they would still hold names and times
 * of the person before. So the login page loads as a new document when such a page was open.
 */
let wasOpen = false;

export function usePrivatePage() {
  useEffect(() => {
    wasOpen = true;
  }, []);
}

/** For the login page. It does not matter how the login ended: here, in another tab, or by the admin. */
export function useCleanDocument() {
  useLayoutEffect(() => {
    if (wasOpen) location.replace(location.href);
  }, []);
}
