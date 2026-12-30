"use client";

import { type FormEvent, useState, useTransition } from "react";
import { finishSetup } from "@/app/actions/account";
import { DEFAULT_LIMIT, DEFAULT_WEEK } from "@/domain/schedule";
import { Button } from "../parts/button";
import { useMessages } from "../parts/toast";
import { OFFLINE } from "../parts/use-form";
import { LIMIT_ERROR, LimitField, readLimit } from "../settings/limit-field";
import { focusProblem, ShiftEditor } from "../settings/shift-editor";
import { draftOf, readWeek } from "../settings/week-draft";
import { AccountPage } from "./account-page";

export function FirstSetup() {
  const { toast } = useMessages();
  const [draft, setDraft] = useState(() => draftOf(DEFAULT_WEEK));
  const [limit, setLimit] = useState(String(DEFAULT_LIMIT));
  const [isTried, setTried] = useState(false);
  const [isBusy, startTransition] = useTransition();

  function submit(event: FormEvent) {
    event.preventDefault();
    setTried(true);
    const week = readWeek(draft);
    const minutes = readLimit(limit);
    if (!week) return focusProblem(draft);
    if (minutes === null) return document.getElementById("setup-limit")?.focus();
    startTransition(async () => {
      const failed = await finishSetup({ week, limit: minutes }).catch((error) => {
        if (String(error?.digest).startsWith("NEXT_")) throw error;
        return true;
      });
      if (failed) toast(OFFLINE);
    });
  }

  return (
    <AccountPage
      wide
      title="Set your working hours"
      text="Late minutes are counted from your start time. You can change this later in Settings."
    >
      <form className="stack" onSubmit={submit} noValidate>
        <ShiftEditor draft={draft} onChange={setDraft} showNoDay={isTried} />
        <LimitField
          id="setup-limit"
          value={limit}
          onChange={setLimit}
          hint="If you go over this limit, your biggest late day becomes a half-day salary cut."
          error={isTried && readLimit(limit) === null ? LIMIT_ERROR : undefined}
        />
        <Button kind="primary" type="submit" large wide busy={isBusy}>
          Save and continue
        </Button>
      </form>
    </AccountPage>
  );
}
