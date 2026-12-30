"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { logOut, replaceTemporaryPassword } from "@/app/actions/account";
import { Button } from "../parts/button";
import { PasswordField } from "../parts/field";
import { useForm } from "../parts/use-form";
import { useLeave } from "../parts/use-leave";
import { AccountPage } from "./account-page";
import { FormError } from "./form-error";
import { RecoveryCodeGone, RecoveryCodePage } from "./recovery-code";
import { PASSWORD_HINT } from "./sign-up";

/** The first login with a temporary password from the admin. */
export function NewPassword({ isDone }: { isDone: boolean }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  useLeave(() => setCode(""));
  const { errors, isBusy, formProps } = useForm(
    ({ password }) => replaceTemporaryPassword(password),
    ({ recoveryCode }) => setCode(recoveryCode),
  );
  if (code) return <RecoveryCodePage code={code} onSaved={() => router.replace("/")} />;
  if (isDone) return <RecoveryCodeGone href="/" label="Go to the app" />;

  return (
    <AccountPage
      title="Set your own password"
      text="Your admin gave you a temporary password. Choose a new one that only you know."
    >
      <form className="stack" {...formProps}>
        <FormError message={errors.form} />
        <PasswordField
          id="own-password"
          name="password"
          label="New password"
          hint={PASSWORD_HINT}
          error={errors.password}
        />
        <Button kind="primary" type="submit" large wide busy={isBusy}>
          Save and continue
        </Button>
      </form>
      <form className="auth__foot" action={logOut}>
        <Button kind="text" type="submit">
          Log out
        </Button>
      </form>
    </AccountPage>
  );
}
