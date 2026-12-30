import type { Metadata } from "next";
import { services } from "@/composition";
import { UsersScreen } from "@/ui/admin/users-screen";
import { requireAdmin } from "../../session";

export const metadata: Metadata = { title: "Users" };
export const instant = false;

export default async function AdminUsersPage() {
  await requireAdmin();
  const { store, clock } = await services();
  const [people, inviteCode] = await Promise.all([store.list(), store.inviteCode()]);
  return (
    <UsersScreen people={people} inviteCode={inviteCode ?? ""} serverTime={clock.now().getTime()} />
  );
}
