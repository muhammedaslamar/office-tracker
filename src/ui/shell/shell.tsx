"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useTransition } from "react";
import { logOut } from "@/app/actions/account";
import { Brand } from "../parts/brand";
import { IconButton } from "../parts/button";
import { Icon, type IconName } from "../parts/icon";
import { usePrivatePage } from "../parts/private-pages";
import { Avatar } from "../parts/status";

type Area = "user" | "admin";
type Item = readonly [href: string, icon: IconName, label: string];

const ITEMS: Record<Area, readonly Item[]> = {
  user: [
    ["/", "house", "Home"],
    ["/calendar", "calendar", "Calendar"],
    ["/reports", "file-text", "Reports"],
    ["/settings", "settings", "Settings"],
  ],
  admin: [
    ["/admin", "clock", "Today"],
    ["/admin/attendance", "list", "Attendance"],
    ["/admin/summary", "chart-no-axes-column", "Summary"],
    ["/admin/users", "users", "Users"],
  ],
};

export function LogOutButton() {
  const [isBusy, startTransition] = useTransition();
  return (
    <IconButton
      icon="log-out"
      label="Log out"
      aria-busy={isBusy || undefined}
      onClick={() => startTransition(() => logOut())}
    />
  );
}

/** The app frame: tabs at the bottom of a phone, and a side menu on a computer. */
export function Shell({
  area,
  name,
  isAdmin = false,
  children,
}: {
  area: Area;
  name: string;
  isAdmin?: boolean;
  children: ReactNode;
}) {
  usePrivatePage();
  const pathname = usePathname();
  const isCurrent = (href: string) =>
    pathname === href || (href.split("/").length > 2 && pathname.startsWith(`${href}/`));
  return (
    <div className={`shell shell--${area}`}>
      {area === "admin" && (
        <header className="shell__top">
          <Brand />
          <Link className="link" href="/">
            My attendance
          </Link>
        </header>
      )}
      <aside className="shell__side">
        <div className="shell__brand">
          <Brand />
        </div>
        <nav className="shell__nav" aria-label="Main">
          {ITEMS[area].map(([href, icon, label]) => (
            <Link key={href} href={href} aria-current={isCurrent(href) ? "page" : undefined}>
              <Icon name={icon} />
              {label}
            </Link>
          ))}
        </nav>
        {area === "admin" ? (
          <AreaLink href="/" icon="house" label="My attendance" />
        ) : (
          isAdmin && <AreaLink href="/admin" icon="users" label="Admin panel" />
        )}
        <div className="shell__me">
          <Avatar name={name} />
          <span>{name}</span>
          <LogOutButton />
        </div>
      </aside>
      <main className="shell__main" id="main" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}

/** The way between the own attendance and the admin panel, under the menu of a computer. */
function AreaLink({ href, icon, label }: { href: string; icon: IconName; label: string }) {
  return (
    <Link className="shell__area" href={href}>
      <Icon name={icon} />
      {label}
    </Link>
  );
}
