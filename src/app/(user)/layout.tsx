import { redirect } from "next/navigation";
import { services } from "@/composition";
import { AttendanceProvider } from "@/ui/attendance/provider";
import { DayEditorProvider } from "@/ui/calendar/day-editor-sheet";
import { KeepFresh } from "@/ui/shell/keep-fresh";
import { Shell } from "@/ui/shell/shell";
import { requireUser } from "../session";

export const instant = false;

/** Loads the attendance once for all four pages, so changing tabs needs no waiting. */
export default async function UserLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  const { members, clock } = await services();
  const member = await members.find(user.id);
  if (!member) redirect("/login");
  const serverTime = clock.now().getTime();
  return (
    <AttendanceProvider member={member} serverTime={serverTime}>
      <KeepFresh loadedAt={serverTime} isRenewalDue={user.isRenewalDue} />
      <DayEditorProvider>
        <Shell area="user" name={member.name} isAdmin={user.role === "admin"}>
          {children}
        </Shell>
      </DayEditorProvider>
    </AttendanceProvider>
  );
}
