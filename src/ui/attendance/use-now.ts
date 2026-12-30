"use client";

import { useEffect, useState } from "react";
import type { Now, Person } from "@/domain/day";
import { toLocal } from "@/domain/local-time";
import { findWorkDate } from "@/domain/work-date";

const CHECK_EVERY = 2_000;
const toMinute = (time: number) => Math.floor(time / 60_000) * 60_000;

/** The current time, counted on from the clock of the server. A wrong clock on the phone changes nothing. */
export function useServerTime(serverTime: number): number {
  const [time, setTime] = useState(toMinute(serverTime));
  useEffect(() => {
    const start = Date.now();
    const update = () => setTime(toMinute(serverTime + Date.now() - start));
    update();
    const timer = setInterval(update, CHECK_EVERY);
    return () => clearInterval(timer);
  }, [serverTime]);
  return time;
}

/** The current work date of the person, and the minutes on it. */
export function useNow(person: Person & { timeZone: string }, serverTime: number): Now {
  const time = useServerTime(serverTime);
  return findWorkDate(person, toLocal(new Date(time), person.timeZone));
}
