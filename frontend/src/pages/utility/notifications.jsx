import React, { useState, useEffect } from "react";
import { Icon } from "@iconify/react";
import Item from "@/pcns/Item";
import useFrontendNotifications from "@/hooks/useFrontendNotifications";
import { live, pcns, inboxItem } from "@/services/NotificationService";
import "@/pcns/pcns.css";

const limit = 20;

/**
 * Full inbox: All/Unread toggle, priority filter, mark-read/read-all, cursor
 * pagination. In demo mode (VITE_PCNS_ENABLED !== "true") the provider supplies
 * static rows and no API call is made.
 */
export default function NotificationPage() {
  const inbox = useFrontendNotifications();
  const [unread, filter] = useState(false);
  const [priority, select] = useState("");
  const [history, move] = useState([]);
  const cursor = history.at(-1);
  const [page, setPage] = useState({});
  const custom = live && Boolean(cursor || unread || priority);
  const key = JSON.stringify([cursor, unread, priority]);

  useEffect(() => {
    if (!custom) return undefined;
    let stale = false;
    pcns
      .getInbox({
        cursor,
        priority: priority || undefined,
        unread: unread || undefined,
        limit,
      })
      .then((result) => {
        if (!stale) {
          setPage({
            key,
            notifications: (result.data ?? []).map(inboxItem),
            next: result.next_cursor,
          });
        }
      })
      .catch(() => {
        if (!stale) setPage({ key, error: true, notifications: [] });
      });
    return () => {
      stale = true;
    };
  }, [custom, key, cursor, priority, unread, inbox.revision]);

  const current = custom
    ? page.key === key
      ? page
      : { loading: true, notifications: [] }
    : inbox;
  const rows = (current.notifications || []).filter(
    (row) => (!unread || row.unread) && (!priority || priority === row.priority),
  );

  return (
    <section className="pcns">
      <div className="rounded-lg bg-white shadow-base dark:bg-slate-800">
        <header className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-4 py-4 dark:border-slate-600">
          <span className="pcns-icon">
            <Icon icon="heroicons-outline:bell" width={20} />
          </span>
          <h1 className="text-base font-medium text-slate-800 dark:text-slate-200">
            Notifications
          </h1>
          <span
            className="ml-auto text-xs text-slate-500 dark:text-slate-400"
            aria-live="polite"
          >
            {inbox.unreadCount} unread
          </span>
          {!live && (
            <span className="pcns-priority" data-level="low">
              Demo
            </span>
          )}
        </header>

        <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-4 py-3 dark:border-slate-600">
          <div className="inline-flex overflow-hidden rounded-lg border border-slate-200 dark:border-slate-600">
            {["All", "Unread"].map((label, i) => (
              <button
                key={label}
                type="button"
                aria-pressed={unread === Boolean(i)}
                className={
                  "px-3 py-1 text-xs " +
                  (unread === Boolean(i)
                    ? "bg-primary-500 text-white"
                    : "text-slate-600 dark:text-slate-300")
                }
                onClick={() => {
                  filter(Boolean(i));
                  move([]);
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <select
            aria-label="Priority"
            className="rounded-lg border border-slate-200 bg-transparent px-2 py-1 text-xs text-slate-600 dark:border-slate-600 dark:text-slate-300"
            value={priority}
            onChange={(e) => {
              select(e.target.value);
              move([]);
            }}
          >
            <option value="">All priorities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="normal">Normal</option>
            <option value="low">Low</option>
          </select>
          {inbox.unreadCount > 0 && (
            <button
              type="button"
              className="ml-auto flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1 text-xs text-primary-500 dark:border-slate-600"
              onClick={() => inbox.markAllAsRead()}
            >
              <Icon icon="heroicons-outline:check" width={14} />
              Mark entire inbox as read
            </button>
          )}
        </div>

        {current.error && (
          <button
            type="button"
            className="block w-full px-4 py-6 text-center text-xs text-danger-500"
            onClick={() => inbox.refresh()}
          >
            Inbox unavailable. Retry
          </button>
        )}
        {current.loading ? (
          <p className="px-4 py-6 text-center text-xs text-slate-500">Loading…</p>
        ) : (
          !current.error &&
          !rows.length && (
            <p className="px-4 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
              No matching notifications.
            </p>
          )
        )}
        {rows.map((item) => (
          <Item key={item.id} item={item} />
        ))}

        {(history.length > 0 || current.next) && (
          <div className="flex gap-2 border-t border-slate-100 px-4 py-3 dark:border-slate-600">
            {history.length > 0 && (
              <button
                type="button"
                className="rounded-lg border border-slate-200 px-3 py-1 text-xs dark:border-slate-600"
                onClick={() => move(history.slice(0, -1))}
              >
                Previous
              </button>
            )}
            {current.next && (
              <button
                type="button"
                className="rounded-lg border border-slate-200 px-3 py-1 text-xs dark:border-slate-600"
                onClick={() => move([...history, current.next])}
              >
                Next
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
