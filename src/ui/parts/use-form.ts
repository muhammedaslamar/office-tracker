"use client";

import { type FormEvent, useEffect, useRef, useState, useTransition } from "react";
import type { FormResult } from "@/application/accounts";
import type { FieldErrors } from "@/application/input";

export const OFFLINE = "Not saved. Check your connection and try again.";

/** Sends a form to a server action and shows the message of each field. */
export function useForm<T extends object>(
  send: (values: Record<string, string>) => Promise<FormResult<T> | void>,
  onDone?: (result: T) => void,
) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [isBusy, startTransition] = useTransition();
  const form = useRef<HTMLFormElement>(null);

  /* The first field with a message gets the focus. */
  useEffect(() => {
    if (Object.keys(errors).length)
      form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [errors]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isBusy) return;
    const values: Record<string, string> = {};
    for (const [key, value] of new FormData(event.currentTarget)) values[key] = String(value);
    startTransition(async () => {
      try {
        const result = await send(values);
        if (result?.errors) setErrors(result.errors);
        else {
          setErrors({});
          if (result) onDone?.(result);
        }
      } catch (error) {
        /* A redirect of the server arrives as an error that Next.js handles. */
        if (isRedirect(error)) throw error;
        setErrors({ form: OFFLINE });
      }
    });
  }

  /** A message goes away as soon as its field is corrected. */
  function clearError(event: FormEvent<HTMLFormElement>) {
    const { name } = event.target as HTMLInputElement;
    if (!errors[name] && !errors.form) return;
    /* A message about the whole form is about all its fields. */
    const others = Object.entries(errors).filter(([key]) => key !== name);
    setErrors(errors.form ? {} : Object.fromEntries(others));
  }

  /* A form that is sent before the page is ready must not put a password in the address. */
  const formProps = {
    ref: form,
    method: "post",
    noValidate: true,
    onSubmit: submit,
    onInput: clearError,
  };
  return { errors, isBusy, formProps };
}

export const isRedirect = (error: unknown) =>
  error instanceof Error && "digest" in error && String(error.digest).startsWith("NEXT_");
