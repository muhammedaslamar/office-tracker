"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { recover } from "@/app/actions/account";
import { Button } from "../parts/button";
import { Field, PasswordField } from "../parts/field";
import { useForm } from "../parts/use-form";
import { useLeave } from "../parts/use-leave";
import { AccountPage } from "./account-page";
import { FormError } from "./form-error";
import { RecoveryCodePage } from "./recovery-code";
import { PASSWORD_HINT } from "./sign-up";

export function ForgotPassword() {
  const router = useRouter();
  const [code, setCode] = useState("");
  useLeave(() => setCode(""));
  const { errors, isBusy, formProps } = useForm(recover, ({ recoveryCode }) =>
    setCode(recoveryCode),
  );
  if (code)
    return (
      <RecoveryCodePage code={code} onSaved={() => router.replace("/login?password=changed")} />
    );

  return (
    <AccountPage title="Set a new password" text="Use the recovery code you saved when you joined.">
      <form className="stack" {...formProps}>
        <FormError message={errors.form} />
        <Field
          id="reset-username"
          name="username"
          label="Username"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          error={errors.username}
        />
        <Field
          id="reset-code"
          name="recoveryCode"
          label="Recovery code"
          hint="You get a new code after this."
          autoCapitalize="characters"
          spellCheck={false}
          error={errors.recoveryCode}
        />
        <PasswordField
          id="reset-password"
          name="password"
          label="New password"
          hint={PASSWORD_HINT}
          error={errors.password}
        />
        <Button kind="primary" type="submit" large wide busy={isBusy}>
          Set new password
        </Button>
      </form>
      <div className="auth__foot">
        <p>No code? Ask your admin to reset your password.</p>
        <Link className="link" href="/login">
          Back to log in
        </Link>
      </div>
    </AccountPage>
  );
}
