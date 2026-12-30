"use client";

import { useTransition } from "react";
import { Button } from "./button";
import { useMessages } from "./toast";

const FAILED = "The file could not be made. Check your connection and try again.";

export interface Download {
  address: string;
  /** Sent in the body, so that names and searches never stand in an address. */
  body?: object;
}

/** Gets an Excel file from the server and saves it on the device. */
export function useDownload() {
  const { toast } = useMessages();
  const [isBusy, startTransition] = useTransition();

  const download = ({ address, body }: Download) =>
    startTransition(async () => {
      const options = body && { method: "POST", body: JSON.stringify(body) };
      const response = await fetch(address, options).catch(() => null);
      const name = response?.headers.get("Content-Disposition")?.match(/filename="(.+?)"/)?.[1];
      /* Without a name it is another page, such as the login page. */
      if (!response?.ok || !name) return toast(FAILED);
      const url = URL.createObjectURL(await response.blob());
      Object.assign(document.createElement("a"), { href: url, download: name }).click();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      toast(`${name} is downloaded`);
    });
  return { download, isBusy };
}

export function DownloadButton({ address, body, disabled }: Download & { disabled?: boolean }) {
  const { download, isBusy } = useDownload();
  return (
    <Button
      icon="download"
      disabled={disabled}
      busy={isBusy}
      onClick={() => download({ address, body })}
    >
      Download Excel
    </Button>
  );
}
