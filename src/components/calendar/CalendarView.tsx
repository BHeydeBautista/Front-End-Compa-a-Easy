"use client";

import { useEffect, useState } from "react";
import { MonthCalendar, type PlayedSession } from "@/components/calendar/MonthCalendar";
import { NoticeBoard, type StaffApi } from "@/components/calendar/NoticeBoard";
import { markNoticesSeen, type Notice } from "@/lib/notices";
import { updateViewer } from "@/lib/use-member";

/** Avisos y calendario juntos: una actividad o una suspensión cambia los días al momento. */
export function CalendarView({ now, sessions, initialNotices, staff }: { now: number; sessions: PlayedSession[]; initialNotices: Notice[] | null; staff: StaffApi | null }) {
  const [notices, setNotices] = useState(initialNotices);

  useEffect(() => {
    if (!notices) return;
    updateViewer({ notices });
    markNoticesSeen(notices);
  }, [notices]);

  return (
    <>
      <NoticeBoard now={now} notices={notices} staff={staff} onChange={setNotices} />
      <MonthCalendar now={now} sessions={sessions} notices={notices ?? []} />
    </>
  );
}
