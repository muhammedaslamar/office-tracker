"use client";

import { useTransition } from "react";
import { Button } from "./button";
import { useMessages } from "./toast";

const FAILED = "The file could not be made. Check your connection and try again.";

/** Gets an Excel file from the server and saves it on the device. */
export function DownloadButton({ address, disabled }: { address: string; disabled?: boolean }) {
  const { toast } = useMessages();
  const [isBusy, startTransition] = useTransition();

  const download = () =>
    startTransition(async () => {
      const response = await fetch(address).catch(() => null);
      const name = response?.headers.get("Content-Disposition")?.match(/filename="(.+?)"/)?.[1];
      /* Without a name it is another page, such as the login page. */
      if (!response?.ok || !name) return toast(FAILED);
      const url = URL.createObjectURL(await response.blob());
      const link = Object.assign(document.createElement("a"), { href: url, download: name });
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      toast(`${name} is downloaded`);
    });

  return (
    <Button icon="download" disabled={disabled} busy={isBusy} onClick={download}>
      Download Excel
    </Button>
  );
}
