"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { renewLogin } from "@/app/actions/account";

const OLD_AFTER = 60_000;

/** Loads the data again when someone comes back to the app, and keeps the login alive while it is used. */
export function KeepFresh({
  isRenewalDue,
  every,
}: {
  isRenewalDue: boolean;
  /** Milliseconds between two updates of a page that shows other people. */
  every?: number;
}) {
  const router = useRouter();

  useEffect(() => {
    if (isRenewalDue) renewLogin().catch(() => {});
  }, [isRenewalDue]);

  useEffect(() => {
    let hiddenAt = Infinity;
    const onChange = () => {
      if (document.visibilityState === "hidden") hiddenAt = Date.now();
      else if (Date.now() - hiddenAt > OLD_AFTER) router.refresh();
    };
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, [router]);

  useEffect(() => {
    if (!every) return;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, every);
    return () => clearInterval(timer);
  }, [router, every]);

  return null;
}
