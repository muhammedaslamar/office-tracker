"use client";

import { useState } from "react";
import { changePassword, makeRecoveryCode, rename } from "@/app/actions/account";
import { FormError } from "../account/form-error";
import { CODE_TEXT, CODE_TITLE, RecoveryCodeForm } from "../account/recovery-code";
import { PASSWORD_HINT } from "../account/sign-up";
import { useAttendance } from "../attendance/provider";
import { Field, PasswordField } from "../parts/field";
import { Sheet } from "../parts/sheet";
import { useMessages } from "../parts/toast";
import { useForm } from "../parts/use-form";
import { SheetForm } from "./sheet-form";

interface Props {
  onClose: () => void;
}

/** Closes the sheet and says what was saved. */
function useDone(onClose: () => void) {
  const { toast } = useMessages();
  return (text: string) => {
    onClose();
    toast(text);
  };
}

export function NameSheet({ onClose }: Props) {
  const { me } = useAttendance();
  const done = useDone(onClose);
  const { errors, isBusy, formProps } = useForm(rename, () => done("Name and username saved"));
  return (
    <Sheet title="Name and username" onClose={onClose}>
      <SheetForm label="Save" busy={isBusy} {...formProps}>
        <FormError message={errors.form} />
        <Field
          id="account-name"
          name="name"
          label="Name"
          autoComplete="name"
          defaultValue={me.name}
          error={errors.name}
        />
        <Field
          id="account-username"
          name="username"
          label="Username"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          defaultValue={me.username}
          hint="You use this to log in."
          error={errors.username}
        />
      </SheetForm>
    </Sheet>
  );
}

export function PasswordSheet({ onClose }: Props) {
  const done = useDone(onClose);
  const { errors, isBusy, formProps } = useForm(changePassword, () => done("Password changed"));
  return (
    <Sheet title="Change password" onClose={onClose}>
      <SheetForm label="Change password" busy={isBusy} {...formProps}>
        <FormError message={errors.form} />
        <PasswordField
          id="password-old"
          name="current"
          label="Current password"
          autoComplete="current-password"
          error={errors.current}
        />
        <PasswordField
          id="password-new"
          name="password"
          label="New password"
          hint={PASSWORD_HINT}
          error={errors.password}
        />
      </SheetForm>
    </Sheet>
  );
}

export function RecoveryCodeSheet({ onClose }: Props) {
  const [code, setCode] = useState("");
  const done = useDone(onClose);
  const { errors, isBusy, formProps } = useForm(
    ({ current }) => makeRecoveryCode(current),
    ({ recoveryCode }) => setCode(recoveryCode),
  );
  if (code)
    return (
      <Sheet key="code" title={CODE_TITLE} subtitle={CODE_TEXT} locked onClose={onClose}>
        <RecoveryCodeForm
          code={code}
          label="Done"
          onSaved={() => done("New recovery code saved")}
        />
      </Sheet>
    );
  return (
    <Sheet key="ask" title="Make a new recovery code?" onClose={onClose}>
      <SheetForm label="Make new code" busy={isBusy} {...formProps}>
        <p>Your old code stops working right away. The new code is shown only once.</p>
        <FormError message={errors.form} />
        <PasswordField
          id="code-password"
          name="current"
          label="Current password"
          autoComplete="current-password"
          error={errors.current}
        />
      </SheetForm>
    </Sheet>
  );
}
