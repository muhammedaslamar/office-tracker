import type { Metadata } from "next";
import Link from "next/link";
import { AccountPage } from "@/ui/account/account-page";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <AccountPage title="This page was not found" text="The link is wrong, or the page has moved.">
      <Link className="button button--primary button--large button--wide" href="/">
        Go to Home
      </Link>
    </AccountPage>
  );
}
