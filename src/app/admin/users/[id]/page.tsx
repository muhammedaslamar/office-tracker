import type { Metadata } from "next";
import { idInput } from "@/application/input";
import { services } from "@/composition";
import { UserNotFound, UserScreen } from "@/ui/admin/user-screen";
import { requireAdmin } from "../../../session";

export const metadata: Metadata = { title: "User record" };
export const instant = false;

export default async function AdminUserPage({ params }: PageProps<"/admin/users/[id]">) {
  await requireAdmin();
  const { members, clock } = await services();
  const id = idInput.safeParse((await params).id);
  const member = id.success ? await members.find(id.data) : null;
  if (!member) return <UserNotFound />;
  return <UserScreen key={member.id} member={member} serverTime={clock.now().getTime()} />;
}
