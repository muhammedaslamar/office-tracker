"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { renewLogin } from "@/app/actions/account";

const OLD_AFTER = 60_000;

/** Loads the data again when someone comes back to the app, and keeps the login alive while it is used. */
export function KeepFresh({ isRenewalDue }: { isRenewalDue: boolean }) {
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

  return null;
}
