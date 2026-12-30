import { services } from "@/composition";
import { KeepFresh } from "@/ui/shell/keep-fresh";
import { Shell } from "@/ui/shell/shell";
import { requireAdmin } from "../session";

export const instant = false;

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const admin = await requireAdmin();
  const { clock } = await services();
  return (
    <>
      <KeepFresh
        loadedAt={clock.now().getTime()}
        isRenewalDue={admin.isRenewalDue}
        every={60_000}
      />
      <Shell area="admin" name={admin.name}>
        {children}
      </Shell>
    </>
  );
}
