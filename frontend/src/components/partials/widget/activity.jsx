import React, { useState, useEffect } from "react";
import DashboardService from "@/services/DashboardService";
import { FiActivity, FiRefreshCw } from "react-icons/fi";

const TrackingParcel = () => {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(false);
    new DashboardService()
      .getList()
      .then((data) => {
        if (active) setActivities(Array.isArray(data) ? data : []);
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
    <div>
      <div className="mb-3 flex justify-end">
        <button
          type="button"
          onClick={() => setRefresh((value) => value + 1)}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-slate-600 hover:bg-slate-100 disabled:opacity-50 dark:text-slate-300 dark:hover:bg-slate-700"
        >
          <FiRefreshCw className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>
      <div className="max-h-[320px] overflow-y-auto" aria-live="polite">
        {loading ? (
          <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
            Loading activity…
          </p>
        ) : error ? (
          <p className="py-6 text-center text-sm text-rose-600 dark:text-rose-400">
            Could not load activity. Refresh to retry.
          </p>
        ) : !activities.length ? (
          <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
            No recent activity
          </p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-700">
            {activities.map((activity, index) => (
              <li key={activity.id || index} className="flex gap-3 py-3">
                <span className="h-fit rounded-lg bg-sky-500/10 p-2 text-sky-600 dark:text-sky-300">
                  <FiActivity size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-medium text-slate-800 dark:text-slate-100">
                    {activity.user_name}
                  </h3>
                  <p className="mt-1 break-words text-xs leading-5 text-slate-600 dark:text-slate-300">
                    {activity.message}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    {activity.created_at}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
export default TrackingParcel;
