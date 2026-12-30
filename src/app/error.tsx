"use client";

import { AccountPage } from "@/ui/account/account-page";
import { Button } from "@/ui/parts/button";

/** Anything unexpected, such as a database that does not answer. The reason is only in the server log. */
export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <AccountPage
      title="Something went wrong"
      text="Your saved punches are safe. Wait a moment and try again."
    >
      <Button kind="primary" large wide onClick={retry}>
        Try again
      </Button>
    </AccountPage>
  );
}
