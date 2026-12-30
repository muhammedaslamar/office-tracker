"use client";

import Link from "next/link";
import { WRONG_LOGIN } from "@/application/messages";
import { logIn } from "@/app/actions/account";
import { Button } from "../parts/button";
import { Field, PasswordField } from "../parts/field";
import { useCleanDocument } from "../parts/private-pages";
import { Icon } from "../parts/icon";
import { useForm } from "../parts/use-form";
import { AccountPage } from "./account-page";
import { FormError } from "./form-error";

export function Login({ hasNewPassword }: { hasNewPassword: boolean }) {
  useCleanDocument();
  const { errors, isBusy, formProps } = useForm(logIn);
  const isWrong = errors.form === WRONG_LOGIN;
  const mark = isWrong ? { "aria-invalid": true, className: "input is-wrong" } : {};
  return (
    <AccountPage title="Log in">
      {hasNewPassword && (
        <p className="auth__note" role="status">
          <Icon name="check" small />
          Your password is changed. Log in with it.
        </p>
      )}
      <form className="stack" {...formProps}>
        <FormError message={errors.form}>
          {isWrong ? "Check both and try again, or reset your password." : undefined}
        </FormError>
        <Field
          id="login-username"
          name="username"
          label="Username"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          error={errors.username}
          {...mark}
        />
        <PasswordField
          id="login-password"
          name="password"
          label="Password"
          autoComplete="current-password"
          error={errors.password}
          {...mark}
        />
        <Button kind="primary" type="submit" large wide busy={isBusy}>
          Log in
        </Button>
        <p className="auth__links">
          <Link className="link" href="/forgot-password">
            Forgot password?
          </Link>
        </p>
      </form>
      <p className="auth__foot">
        New here?{" "}
        <Link className="link" href="/sign-up">
          Create an account
        </Link>
      </p>
    </AccountPage>
  );
}
