import type { ReactNode } from "react";
import { Brand } from "../parts/brand";
import { classNames } from "../parts/class-names";

/** The frame of the pages before the app: login, sign-up and setup. */
export function AccountPage({
  title,
  text,
  wide = false,
  children,
}: {
  title: string;
  text?: string;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <main id="main" tabIndex={-1}>
      <div className="auth">
        <div className={classNames("auth__box", wide && "auth__box--wide")}>
          <Brand />
          <div className="auth__head">
            <h1>{title}</h1>
            {text && <p>{text}</p>}
          </div>
          {children}
        </div>
      </div>
    </main>
  );
}
