import React from "react";
import { Menu } from "@headlessui/react";
import { Link } from "react-router-dom";
import { Icon } from "@iconify/react";
import Item from "@/pcns/Item";
import useFrontendNotifications from "@/hooks/useFrontendNotifications";
import "@/pcns/pcns.css";

const countLabel = (value) =>
  Number(value || 0) > 99 ? "99+" : Number(value || 0).toLocaleString("en-GB");

/**
 * Header bell. Reads the shared NotificationProvider context (live inbox when
 * VITE_PCNS_ENABLED=true, static demo inbox otherwise).
 */
const Notification = () => {
  const { loading, error, notifications, unreadCount, markAllAsRead, context } =
    useFrontendNotifications();
  const count = countLabel(unreadCount);

  return (
    <Menu as="div" className="relative inline-block">
      <Menu.Button
        className="relative lg:h-[32px] lg:w-[32px] lg:bg-slate-100 text-slate-900 lg:dark:bg-slate-900 dark:text-white cursor-pointer rounded-full text-[20px] flex flex-col items-center justify-center"
        aria-label={`Notifications (${unreadCount} unread)`}
      >
        <Icon icon="heroicons-outline:bell" />
        {unreadCount > 0 && <span className="pcns-badge">{count}</span>}
      </Menu.Button>
      <Menu.Items className="absolute right-0 z-[999] mt-2 w-[330px] max-w-[90vw] rounded-lg bg-white shadow-dropdown outline-none dark:bg-slate-800">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-600">
          <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
            Notifications
          </span>
          <span className="flex items-center gap-3">
            {unreadCount > 0 && (
              <button
                type="button"
                className="flex items-center gap-1 text-xs text-primary-500 hover:underline"
                onClick={() => markAllAsRead()}
              >
                <Icon icon="heroicons-outline:check" width={14} />
                Mark all read
              </button>
            )}
            <Link
              to="/notifications"
              className="text-xs text-slate-700 underline dark:text-slate-200"
            >
              View all
            </Link>
          </span>
        </div>
        <div className="pcns-scroll">
          {notifications.slice(0, 5).map((item) => (
            <Menu.Item key={item.id}>
              {({ close }) => <Item item={item} compact close={close} />}
            </Menu.Item>
          ))}
          {(error || loading || !notifications.length) && (
            <p className="px-4 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
              {error
                ? "Inbox unavailable"
                : loading
                  ? "Loading…"
                  : "No notifications yet"}
            </p>
          )}
        </div>
        {context?.manage && (
          <Menu.Item>
            <Link
              to="/notifications/rules"
              className="block border-t border-slate-100 px-4 py-3 text-xs font-medium text-primary-500 dark:border-slate-600"
            >
              Notification rules
            </Link>
          </Menu.Item>
        )}
      </Menu.Items>
    </Menu>
  );
};

export default Notification;
