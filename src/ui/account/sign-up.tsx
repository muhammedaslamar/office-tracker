"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { signUp } from "@/app/actions/account";
import { Button } from "../parts/button";
import { Field, PasswordField } from "../parts/field";
import { Icon } from "../parts/icon";
import { useForm } from "../parts/use-form";
import { useLeave } from "../parts/use-leave";
import { AccountPage } from "./account-page";
import { FormError } from "./form-error";
import { RecoveryCodeGone, RecoveryCodePage } from "./recovery-code";

export const PASSWORD_HINT = "At least 8 characters.";

/** `isSignedIn`: the account exists already. Then only the recovery code is left to show. */
export function SignUp({ isSignedIn }: { isSignedIn: boolean }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  useLeave(() => setCode(""));
  const { errors, isBusy, formProps } = useForm(
    (values) => signUp({ ...values, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone }),
    ({ recoveryCode }) => setCode(recoveryCode),
  );
  if (code) return <RecoveryCodePage code={code} onSaved={() => router.replace("/setup")} />;
  if (isSignedIn) return <RecoveryCodeGone href="/setup" label="Go on to your working hours" />;

  return (
    <AccountPage title="Create your account" text="You need an invite code from your admin.">
      <form className="stack" {...formProps}>
        <FormError message={errors.form} />
        <Field id="signup-name" name="name" label="Name" autoComplete="name" error={errors.name} />
        <Field
          id="signup-username"
          name="username"
          label="Username"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          hint="You use this to log in."
          error={errors.username}
        />
        <PasswordField
          id="signup-password"
          name="password"
          label="Password"
          hint={PASSWORD_HINT}
          error={errors.password}
        />
        <Field
          id="signup-code"
          name="inviteCode"
          label="Invite code"
          autoCapitalize="characters"
          spellCheck={false}
          error={errors.inviteCode}
        />
        <p className="auth__plain">
          <Icon name="eye" small />
          <span>The admin can see your attendance: punch times, late minutes and leave.</span>
        </p>
        <Button kind="primary" type="submit" large wide busy={isBusy}>
          Create account
        </Button>
      </form>
      <p className="auth__foot">
        Have an account?{" "}
        <Link className="link" href="/login">
          Log in
        </Link>
      </p>
    </AccountPage>
  );
}
