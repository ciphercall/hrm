import React from "react";
import { Icon } from "@iconify/react";
import NotificationIcon from "@/components/NotificationIcon";
import useFrontendNotifications from "@/hooks/useFrontendNotifications";
import { notifyError } from "@/lib/toast";
import { pickText } from "@/pcns/normalize";
import "@/pcns/pcns.css";

const PRIORITIES = {
  critical: "Critical",
  high: "High",
  normal: "Normal",
  low: "Low",
};

export default function Item({ item, compact = false, close }) {
  const { open, markAsRead } = useFrontendNotifications();
  // No i18n layer: English first, Bangla fallback (both come from the Hub).
  const title = pickText(item.title, "en");
  const body = pickText(item.body, "en");
  const unread = Boolean(item.unread);

  return (
    <div className="flex items-center gap-2 border-b border-slate-100 px-4 dark:border-slate-700">
      <button
        type="button"
        onClick={() => {
          close?.();
          open(item);
        }}
        className="pcns-row flex min-w-0 flex-1 items-start gap-3 py-3 text-left"
        data-unread={unread}
      >
        <NotificationIcon item={item} />
        <span className="min-w-0 flex-1 break-words">
          <span className="flex items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-100">
            {title}
            {unread && <span aria-label="Unread" className="pcns-dot" />}
          </span>
          <span className="mt-1 block text-xs text-slate-600 dark:text-slate-300">
            {body}
          </span>
          <span className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="pcns-priority" data-level={item.priority}>
              {PRIORITIES[item.priority] || item.priority}
            </span>
            {item.createdAt && (
              <time dateTime={item.createdAt}>
                {new Date(item.createdAt).toLocaleString("en-GB", {
                  day: "numeric",
                  month: "short",
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </time>
            )}
          </span>
        </span>
        {!compact && item.routeKey && item.recordId && (
          <Icon
            icon="heroicons-outline:chevron-right"
            className="mt-2 h-4 w-4 shrink-0 text-slate-400"
          />
        )}
      </button>
      {unread &&
        (compact ? (
          <span className="pcns-dot" aria-label="Unread" />
        ) : (
          <button
            type="button"
            title="Mark as read"
            aria-label="Mark as read"
            className="rounded-lg p-2 text-primary-500 hover:bg-primary-50"
            onClick={() => markAsRead(item.id).catch(notifyError)}
          >
            <Icon icon="heroicons-outline:check" width={18} />
          </button>
        ))}
    </div>
  );
}
