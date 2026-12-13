"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Bell } from "lucide-react";

export function NotificationBell({ unreadCount }: { unreadCount: number | null }) {
  useEffect(() => {
    const result = unreadCount
      ? navigator.setAppBadge?.(unreadCount)
      : navigator.clearAppBadge?.();
    if (result) {
      void result.catch((error: unknown) => console.error("Could not update the app icon badge.", error));
    }
  }, [unreadCount]);

  const countLabel = unreadCount === null ? null : unreadCount > 99 ? "99+" : String(unreadCount);

  return (
    <Link
      href="/notifications"
      className="notification-bell"
      aria-label={unreadCount === null ? "Notifications" : `Notifications${unreadCount ? `, ${unreadCount} non lue${unreadCount > 1 ? "s" : ""}` : ""}`}
      title="Notifications"
    >
      <Bell size={18} aria-hidden="true" />
      {unreadCount !== null && unreadCount > 0 && (
        <span className="notification-bell-count" aria-hidden="true">{countLabel}</span>
      )}
    </Link>
  );
}
