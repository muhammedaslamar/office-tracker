import { KeepFresh } from "@/ui/shell/keep-fresh";
import { Shell } from "@/ui/shell/shell";
import { requireAdmin } from "../session";

export const instant = false;

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const admin = await requireAdmin();
  return (
    <>
      <KeepFresh isRenewalDue={admin.isRenewalDue} every={60_000} />
      <Shell area="admin" name={admin.name}>
        {children}
      </Shell>
    </>
  );
}
