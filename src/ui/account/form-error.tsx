import { Notice } from "../parts/notice";

/** A message about the whole form, read out when it appears. */
export function FormError({ message, children }: { message?: string; children?: string }) {
  return (
    <div id="log-in-error" role="alert">
      {message && <Notice title={message}>{children}</Notice>}
    </div>
  );
}
