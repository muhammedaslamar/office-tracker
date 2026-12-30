"use client";

import {
  createContext,
  type ReactNode,
  useContext,
  useOptimistic,
  useRef,
  useTransition,
} from "react";
import { undo } from "@/app/actions/attendance";
import { applyChange, type Change, type Outcome } from "@/application/change";
import type { Member, Saved } from "@/application/ports";
import type { Now } from "@/domain/day";
import { useMessages } from "../parts/toast";
import { isRedirect, OFFLINE } from "../parts/use-form";
import { cutNews, lateNews } from "./news";
import { useNow } from "./use-now";

interface NewChange {
  /** The same rule that the server uses, so the screen changes at once. */
  decide: (me: Member, now: Now) => Outcome;
  send: () => Promise<Saved>;
  /** What the message says. It gets the change that the server saved. */
  message: string | ((change: Change) => string);
  /** A shorter start for the message, when it also tells about late minutes or salary cuts. */
  short?: string;
  /** A punch says nothing about late minutes, because the screen shows them already. */
  isPunch?: boolean;
  /** Where the focus goes when the button that was used is gone. */
  focusAfter?: string;
}

interface Attendance {
  me: Member;
  now: Now;
  isSaving: boolean;
  /** Shows and saves a change, and offers Undo. False when the rules do not allow it. */
  change: (change: NewChange) => boolean;
}

const AttendanceContext = createContext<Attendance | null>(null);

export function useAttendance(): Attendance {
  const attendance = useContext(AttendanceContext);
  if (!attendance) throw new Error("AttendanceProvider is missing.");
  return attendance;
}

/** Holds the attendance of the person who is logged in, for all four pages. */
export function AttendanceProvider({
  member,
  serverTime,
  children,
}: {
  member: Member;
  serverTime: number;
  children: ReactNode;
}) {
  const { toast, announce } = useMessages();
  const [me, showChange] = useOptimistic(member, applyChange<Member>);
  const [isSaving, startTransition] = useTransition();
  const now = useNow(me, serverTime);
  const isPunching = useRef(false);

  function takeBack(changeId: string) {
    startTransition(async () => {
      const result = await undo(changeId).catch(keepRedirect);
      if (!result) toast(OFFLINE);
      else if (result.problem) toast(result.problem);
      else announce("Undone");
    });
  }

  function change({ decide, send, message, short = "Saved", isPunch, focusAfter }: NewChange) {
    /* Two fast taps are one punch. */
    if (isPunch && isPunching.current) return false;
    const outcome = decide(me, now);
    if (outcome.problem !== undefined) {
      toast(outcome.problem);
      return false;
    }
    isPunching.current = Boolean(isPunch);
    startTransition(async () => {
      showChange(outcome.change);
      const saved = await send().catch(keepRedirect);
      isPunching.current = false;
      if (!saved) return toast(OFFLINE);
      if (saved.problem !== undefined) return toast(saved.problem);
      const after = applyChange(me, saved.change);
      const text = typeof message === "string" ? message : message(saved.change);
      const news = [cutNews(me, after, now), isPunch ? "" : lateNews(me, after, now)]
        .filter(Boolean)
        .join(" ");
      toast(news ? `${isPunch ? text : short}. ${news}` : text, {
        label: "Undo",
        run: () => takeBack(saved.changeId),
      });
      if (focusAfter) requestAnimationFrame(() => focusWhenLost(focusAfter));
    });
    return true;
  }

  return <AttendanceContext value={{ me, now, isSaving, change }}>{children}</AttendanceContext>;
}

/** Nothing for a lost connection. A redirect of the server goes on to Next.js. */
function keepRedirect(error: unknown): undefined {
  if (isRedirect(error)) throw error;
}

function focusWhenLost(selector: string) {
  if (document.activeElement && document.activeElement !== document.body) return;
  document.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true });
}
