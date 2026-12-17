import React, { useState, useEffect } from "react";
import DashboardService from "@/services/DashboardService";
import Card from "@/components/ui/Card";
import { FiBell, FiRefreshCw } from "react-icons/fi";
import dayjs from "dayjs";

const NoticeView = () => {
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(false);
    new DashboardService()
      .getNoticeDashboard()
      .then((data) => {
        if (active) setNotices(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refresh]);

  return (
    <Card
      title="Notice board"
      subtitle="Latest announcements"
      className="rounded-2xl border border-slate-200 dark:border-slate-700"
      headerslot={
        <button
          type="button"
          onClick={() => setRefresh((value) => value + 1)}
          disabled={loading}
          aria-label="Refresh notices"
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50 dark:text-slate-300 dark:hover:bg-slate-700"
        >
          <FiRefreshCw className={loading ? "animate-spin" : ""} />
        </button>
      }
    >
      <div className="max-h-[420px] overflow-y-auto" aria-live="polite">
        {loading ? (
          <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
            Loading notices…
          </p>
        ) : error ? (
          <p className="py-8 text-center text-sm text-rose-600 dark:text-rose-400">
            Could not load notices. Refresh to retry.
          </p>
        ) : !notices.length ? (
          <div className="py-8 text-center text-slate-500 dark:text-slate-400">
            <FiBell className="mx-auto mb-3 h-6 w-6" />
            <p className="text-sm">No notices available</p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-700">
            {notices.map((notice, index) => (
              <li
                key={notice.id || index}
                className="flex gap-3 py-4 first:pt-0"
              >
                <span className="h-fit rounded-lg bg-emerald-500/10 p-2 text-emerald-600 dark:text-emerald-300">
                  <FiBell size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {notice.nTitle}
                  </h3>
                  <p className="mt-1 whitespace-pre-line break-words text-xs leading-5 text-slate-600 dark:text-slate-300">
                    {notice.content}
                  </p>
                  {notice.postDate && dayjs(notice.postDate).isValid() && (
                    <time className="mt-2 block text-xs text-slate-400">
                      {dayjs(notice.postDate).format("MMM D, YYYY")}
                    </time>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
};
export default NoticeView;
