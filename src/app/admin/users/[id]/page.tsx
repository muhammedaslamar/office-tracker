import type { Metadata } from "next";
import { services } from "@/composition";
import { workDateAt } from "@/domain/work-date";
import { readPeriod } from "@/ui/admin/period";
import { UserNotFound, UserScreen } from "@/ui/admin/user-screen";
import { requireAdmin } from "../../../session";

export const metadata: Metadata = { title: "User record" };
export const instant = false;

export default async function AdminUserPage({
  params,
  searchParams,
}: PageProps<"/admin/users/[id]">) {
  await requireAdmin();
  const { members, clock } = await services();
  const member = await members.find((await params).id);
  if (!member) return <UserNotFound />;
  const time = clock.now();
  const { today } = workDateAt(member, time);
  return (
    <UserScreen
      key={member.id}
      member={member}
      serverTime={time.getTime()}
      period={readPeriod(await searchParams, today)}
    />
  );
}
