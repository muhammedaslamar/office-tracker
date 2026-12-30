"use client";

import { useEffect, useState } from "react";
import type { Now, Person } from "@/domain/day";
import { workDateAt } from "@/domain/work-date";
import { createServerClock } from "./server-clock";

const CHECK_EVERY = 2_000;
const toMinute = (time: number) => Math.floor(time / 60_000) * 60_000;

/* Outside the page, because the Back button can make an older page again. */
const serverClock = createServerClock();

/** The current time, counted on from the clock of the server. A wrong clock on the phone changes nothing. */
export function useServerTime(serverTime: number): number {
  const [time, setTime] = useState(toMinute(serverTime));
  useEffect(() => {
    serverClock.set(serverTime);
    const update = () => setTime(toMinute(serverClock.now()));
    update();
    const timer = setInterval(update, CHECK_EVERY);
    return () => clearInterval(timer);
  }, [serverTime]);
  return time;
}

/** The current work date of the person, and the minutes on it. */
export function useNow(person: Person & { timeZone: string }, serverTime: number): Now {
  const time = useServerTime(serverTime);
  return workDateAt(person, new Date(time));
}
