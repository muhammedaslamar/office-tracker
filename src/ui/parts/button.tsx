import type { ComponentProps } from "react";
import { classNames } from "./class-names";
import { Icon, type IconName } from "./icon";

interface Look {
  kind?: "primary" | "secondary" | "text" | "danger";
  icon?: IconName;
  large?: boolean;
  wide?: boolean;
}

export function Button({
  kind = "secondary",
  icon,
  large,
  wide,
  busy = false,
  type = "button",
  className,
  onClick,
  children,
  ...props
}: Look & { busy?: boolean } & ComponentProps<"button">) {
  return (
    <button
      type={type}
      className={classNames(
        "button",
        `button--${kind}`,
        large && "button--large",
        wide && "button--wide",
        className,
      )}
      aria-busy={busy || undefined}
      /* A button that is still working ignores a second tap, but keeps its focus. */
      onClick={(event) => (busy ? event.preventDefault() : onClick?.(event))}
      {...props}
    >
      {icon && !busy && <Icon name={icon} small />}
      {children}
    </button>
  );
}

export function IconButton({
  icon,
  label,
  ...props
}: { icon: IconName; label: string } & ComponentProps<"button">) {
  return (
    <button type="button" className="icon-button" aria-label={label} title={label} {...props}>
      <Icon name={icon} />
    </button>
  );
}
