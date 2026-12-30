"use client";

import { usePathname } from "next/navigation";
import { createContext, type ReactNode, useContext, useState } from "react";
import type { IsoDate } from "@/domain/calendar-date";
import { formatDate, formatLongDate } from "@/domain/format";
import { useAttendance } from "../attendance/provider";
import { Sheet } from "../parts/sheet";
import { useMessages } from "../parts/toast";
import { currentDraft, type DayDraft, draftOf, isChanged } from "./day-draft";
import { DayEditor } from "./day-editor";

interface DayEditorSheet {
  openDay: (date: IsoDate, focusOn?: "in" | "out") => void;
  /** Typed times that were left without saving can be opened again. */
  offerDraft: (draft: DayDraft, reopen?: (draft: DayDraft) => void) => void;
}

const DayEditorContext = createContext<DayEditorSheet | null>(null);

export function useDayEditor(): DayEditorSheet {
  const editor = useContext(DayEditorContext);
  if (!editor) throw new Error("DayEditorProvider is missing.");
  return editor;
}

/** The sheet with one day. Home, Calendar and Reports open it. */
export function DayEditorProvider({ children }: { children: ReactNode }) {
  const { me } = useAttendance();
  const { toast } = useMessages();
  const pathname = usePathname();
  const [open, setOpen] = useState<{
    draft: DayDraft;
    pathname: string;
    focusOn?: "in" | "out";
  } | null>(null);

  const openDraft = (draft: DayDraft, focusOn?: "in" | "out") =>
    setOpen({ draft, focusOn, pathname });

  function offerDraft(draft: DayDraft, reopen: (draft: DayDraft) => void = openDraft) {
    if (!isChanged(me, draft)) return;
    toast(`Changes to ${formatDate(draft.date)} were not saved`, {
      label: "Edit again",
      run: () => reopen(draft),
    });
  }

  const editor = {
    openDay: (date: IsoDate, focusOn?: "in" | "out") => openDraft(draftOf(me, date), focusOn),
    offerDraft,
  };
  /* The sheet belongs to the page it was opened on. */
  const isOpen = open?.pathname === pathname;
  const draft = isOpen ? currentDraft(me, open.draft.date, open.draft) : null;

  return (
    <DayEditorContext value={editor}>
      {children}
      {open && draft && (
        <Sheet
          title={formatLongDate(draft.date)}
          onClose={() => {
            setOpen(null);
            offerDraft(draft);
          }}
        >
          <DayEditor
            draft={draft}
            focusOn={open.focusOn}
            onChange={(next) => setOpen({ ...open, draft: next })}
            onSaved={() => setOpen(null)}
          />
        </Sheet>
      )}
    </DayEditorContext>
  );
}
