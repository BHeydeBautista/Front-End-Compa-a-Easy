"use client";

import Link from "next/link";
import { Bell } from "lucide-react";
import { useSyncExternalStore } from "react";
import { SEEN_EVENT, currentNotices, lastSeenNotice, type Notice } from "@/lib/notices";
import { argentinaDate } from "@/lib/schedule";

const subscribe = (onChange: () => void) => {
  window.addEventListener(SEEN_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(SEEN_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
};

/** Campana con los avisos sin leer. Se dan por leídos al abrir el calendario. */
export function NoticeBell({ notices }: { notices: Notice[] }) {
  const unread = useSyncExternalStore(
    subscribe,
    () => {
      const seen = lastSeenNotice();
      return currentNotices(notices, argentinaDate(Date.now())).filter((n) => n.id > seen).length;
    },
    () => 0,
  );
  const label = unread ? `Avisos: ${unread} sin leer` : "Avisos";
  return (
    <Link
      href="/calendario#avisos"
      aria-label={label}
      title={label}
      className="relative grid h-11 w-11 shrink-0 place-items-center rounded-full border border-foreground/10 bg-background text-foreground transition-colors hover:bg-foreground/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40"
    >
      <Bell className="h-5 w-5" aria-hidden="true" />
      {unread ? (
        <span aria-hidden="true" className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-leader px-1 text-xs font-bold tabular-nums text-black">
          {unread}
        </span>
      ) : null}
    </Link>
  );
}
