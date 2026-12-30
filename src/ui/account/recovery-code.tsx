"use client";

import Link from "next/link";
import { type FormEvent, useRef, useState } from "react";
import { useBackStep } from "../parts/back-step";
import { Button } from "../parts/button";
import { Checkbox } from "../parts/choices";
import { CopyButton } from "../parts/copy-button";
import { AccountPage } from "./account-page";

export const CODE_TITLE = "Save your recovery code";
export const CODE_TEXT = "Use this code if you forget your password. It is shown only once.";

/** The code, and a button that works only after the person says that it is saved. */
export function RecoveryCodeForm({
  code,
  label,
  onSaved,
}: {
  code: string;
  label: string;
  onSaved: () => void;
}) {
  const text = useRef<HTMLElement>(null);
  const [isSaved, setSaved] = useState(false);
  function submit(event: FormEvent) {
    event.preventDefault();
    if (isSaved) onSaved();
  }
  return (
    <form className="stack" onSubmit={submit}>
      <div className="code">
        <code ref={text}>{code}</code>
        <CopyButton target={text} />
      </div>
      <div>
        <Checkbox id="code-saved" isChecked={isSaved} onChange={setSaved}>
          I have saved this code
        </Checkbox>
      </div>
      <div className="sheet-action">
        <Button kind="primary" type="submit" large wide disabled={!isSaved}>
          {label}
        </Button>
      </div>
    </form>
  );
}

export function RecoveryCodePage({ code, onSaved }: { code: string; onSaved: () => void }) {
  /* Back must not lose a code that is shown once. */
  useBackStep(() => {}, true);
  return (
    <AccountPage title={CODE_TITLE} text={CODE_TEXT}>
      <RecoveryCodeForm code={code} label="Continue" onSaved={onSaved} />
    </AccountPage>
  );
}

export function RecoveryCodeGone({ href, label }: { href: string; label: string }) {
  return (
    <AccountPage
      title="This code is no longer shown"
      text="A recovery code is shown only once. You can make a new one in Settings."
    >
      <p className="auth__foot">
        <Link className="link" href={href}>
          {label}
        </Link>
      </p>
    </AccountPage>
  );
}
