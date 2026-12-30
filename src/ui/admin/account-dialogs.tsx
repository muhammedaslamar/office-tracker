"use client";

import { type FormEvent, useRef, useState, useTransition } from "react";
import { changeInviteCode, deleteUser, resetPassword } from "@/app/actions/admin";
import type { AccountRow } from "@/application/ports";
import { plural } from "@/domain/format";
import { Button } from "../parts/button";
import { CopyButton } from "../parts/copy-button";
import { Field } from "../parts/field";
import { Sheet } from "../parts/sheet";
import { useMessages } from "../parts/toast";
import { isRedirect, OFFLINE } from "../parts/use-form";
import { firstNameOf } from "./parts";

interface Props {
  person: AccountRow;
  onClose: () => void;
}

/** Runs one admin action. A problem goes into a message, and the dialog closes. */
export function useAdminAction() {
  const { toast } = useMessages();
  const [isBusy, startTransition] = useTransition();
  function run<T extends object>(
    action: () => Promise<T | { problem: string }>,
    onDone: (result: T) => void,
    onProblem?: () => void,
  ) {
    startTransition(async () => {
      const result = await action().catch((error) => {
        if (isRedirect(error)) throw error;
        return { problem: OFFLINE };
      });
      if ("problem" in result && result.problem !== undefined) {
        toast(result.problem);
        onProblem?.();
      } else onDone(result as T);
    });
  }
  return { run, isBusy };
}

export function ResetDialog({ person, onClose }: Props) {
  const { run, isBusy } = useAdminAction();
  const [password, setPassword] = useState("");
  const text = useRef<HTMLElement>(null);

  if (password)
    return (
      <Sheet
        key="password"
        locked
        title={`Temporary password for ${person.name}`}
        onClose={onClose}
        foot={
          <Button kind="primary" onClick={onClose}>
            Done
          </Button>
        }
      >
        <div className="secret">
          <code ref={text}>{password}</code>
          <CopyButton target={text} />
        </div>
        <p>It is shown only once. Copy it before you close this.</p>
      </Sheet>
    );
  return (
    <Sheet
      key="ask"
      locked={isBusy}
      title={`Reset password for ${person.name}`}
      onClose={onClose}
      foot={
        <>
          <Button disabled={isBusy} onClick={onClose}>
            Cancel
          </Button>
          <Button
            kind="primary"
            busy={isBusy}
            onClick={() =>
              run(
                () => resetPassword(person.id),
                (result) => setPassword(result.password),
                onClose,
              )
            }
          >
            Create password
          </Button>
        </>
      }
    >
      <p>
        The current password and the recovery code stop working. You get a temporary password to
        give to {firstNameOf(person.name)}.
      </p>
    </Sheet>
  );
}

export function DeleteDialog({ person, onClose, onDeleted }: Props & { onDeleted: () => void }) {
  const { toast } = useMessages();
  const { run, isBusy } = useAdminAction();
  const [typed, setTyped] = useState("");
  const isSame = typed.trim() === person.username;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!isSame || isBusy) return;
    run(
      () => deleteUser(person.id, typed),
      () => {
        onDeleted();
        toast(`${person.name} was deleted`);
      },
      onClose,
    );
  }

  return (
    <Sheet
      locked={isBusy}
      title={`Delete ${person.name}?`}
      onClose={onClose}
      foot={
        <>
          <Button disabled={isBusy} onClick={onClose}>
            Cancel
          </Button>
          <Button kind="danger" type="submit" form="delete-form" disabled={!isSame} busy={isBusy}>
            Delete user
          </Button>
        </>
      }
    >
      <p>
        This deletes the account, {plural(person.records, "attendance record")}, the leave days and
        the shift. It cannot be undone.
      </p>
      <p className="muted">
        To only stop {firstNameOf(person.name)} from logging in, disable the account.
      </p>
      <form id="delete-form" onSubmit={submit}>
        <Field
          id="delete-name"
          label={
            <>
              Type <b>{person.username}</b> to confirm
            </>
          }
          autoCapitalize="none"
          spellCheck={false}
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
        />
      </form>
    </Sheet>
  );
}

export function InviteDialog({ code, onClose }: { code: string; onClose: () => void }) {
  const { toast } = useMessages();
  const { run, isBusy } = useAdminAction();
  return (
    <Sheet
      locked={isBusy}
      title="Change the invite code?"
      onClose={onClose}
      foot={
        <>
          <Button disabled={isBusy} onClick={onClose}>
            Cancel
          </Button>
          <Button
            kind="primary"
            busy={isBusy}
            onClick={() =>
              run(
                changeInviteCode,
                (result) => {
                  onClose();
                  toast(`The new invite code is ${result.code}`);
                },
                onClose,
              )
            }
          >
            Change code
          </Button>
        </>
      }
    >
      <p>
        {code && `The old code, ${code}, stops working at once. `}People who already have an account
        are not affected.
      </p>
    </Sheet>
  );
}
