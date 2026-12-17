import { startTransition, useEffect, useMemo, useRef, useState } from "react";
import { zktecoApi, timeAgo } from "../zktecoApi";
import useDarkMode from "@/hooks/useDarkMode";
import { isRateLimitError, rateLimitCooldownMs } from "@/utils/rateLimit";
import {
  PAGE_SIZE,
  defaultPage,
  initialTabLoading,
  initialFilters,
  initialSorts,
  TABS,
  normalizePage,
  sortRows,
  donutStyleFrom,
} from "../components/ZktecoDashboardPrimitives";

const POLL_INTERVAL_MS = 30000;

// ZKTeco dashboard-এর fetch, polling, filter, sorting ও theme-dependent display state পরিচালনা করি।
export default function useZktecoDashboard(embedded) {
  const [isDark] = useDarkMode();
  const [stats, setStats] = useState({
    total_logs: 0,
    today_events: 0,
    total_users: 0,
    devices: [],
    endpoint_stats: [],
    upload_stats: {},
  });
  const [events, setEvents] = useState([]);
  const [states, setStates] = useState([]);
  const [users, setUsers] = useState([]);
  const [rawLogs, setRawLogs] = useState([]);
  const [activeTab, setActiveTab] = useState("events");
  const [statsLoading, setStatsLoading] = useState(false);
  const [tabLoading, setTabLoading] = useState(initialTabLoading);
  const [error, setError] = useState("");
  const [eventsPage, setEventsPage] = useState(defaultPage);
  const [statusPage, setStatusPage] = useState(defaultPage);
  const [usersPage, setUsersPage] = useState(defaultPage);
  const [rawPage, setRawPage] = useState(defaultPage);
  const [filters, setFilters] = useState(initialFilters);
  const [sorts, setSorts] = useState(initialSorts);
  const [deviceToSync, setDeviceToSync] = useState("");
  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [modalSaving, setModalSaving] = useState(false);
  const pagesRef = useRef({ events: 1, status: 1, users: 1, raw: 1 });
  const activeTabRef = useRef("events");
  const filtersRef = useRef(initialFilters);
  const mountedRef = useRef(false);
  const bootstrappedRef = useRef(false);
  const requestIdsRef = useRef({
    stats: 0,
    events: 0,
    status: 0,
    users: 0,
    raw: 0,
  });
  const controllersRef = useRef({});
  const scheduledWorkRef = useRef({ boot: null, prefetch: null });
  const pollPausedUntilRef = useRef(0);

  // Statistics থেকে online count ও dropdown-এর serial list আলাদা করে রাখি।
  const onlineDevices = useMemo(
    () => (stats.devices || []).filter((d) => d.is_online).length,
    [stats.devices]
  );
  const knownDevices = useMemo(
    () => (stats.devices || []).map((d) => d.sn).filter(Boolean),
    [stats.devices]
  );

  // Active tab ও filters অনুযায়ী API query string বানাই।
  const buildTabPath = (
    tab,
    page = 1,
    nextFilters = filtersRef.current[tab]
  ) => {
    const params = new URLSearchParams({
      page: String(page),
      per_page: String(PAGE_SIZE),
    });

    if (tab === "events") {
      if (nextFilters.range) params.set("range", nextFilters.range);
      if (nextFilters.device_sn) params.set("device_sn", nextFilters.device_sn);
      if (nextFilters.pin) params.set("pin", nextFilters.pin);
      if (nextFilters.direction) params.set("direction", nextFilters.direction);
      if (nextFilters.verify) params.set("verify", nextFilters.verify);
      if (nextFilters.search) params.set("search", nextFilters.search);
      return `access-events?${params.toString()}`;
    }

    if (tab === "status") {
      if (nextFilters.sn) params.set("sn", nextFilters.sn);
      return `device-status?${params.toString()}`;
    }

    if (tab === "users") {
      if (nextFilters.device_sn) params.set("device_sn", nextFilters.device_sn);
      if (nextFilters.sync_status)
        params.set("sync_status", nextFilters.sync_status);
      if (nextFilters.search) params.set("search", nextFilters.search);
      return `users?${params.toString()}`;
    }

    if (nextFilters.endpoint) params.set("endpoint", nextFilters.endpoint);
    if (nextFilters.method) params.set("method", nextFilters.method);
    if (nextFilters.sn) params.set("sn", nextFilters.sn);
    if (nextFilters.search) params.set("search", nextFilters.search);
    return `raw-logs?${params.toString()}`;
  };

  // নির্দিষ্ট resource-এর request এখনো চলছে কি না যাচাই করি।
  const hasActiveRequest = (key) => {
    const controller = controllersRef.current[key];
    return !!controller && !controller.signal.aborted;
  };

  // Dashboard stats load করি; request id দিয়ে পুরনো response overwrite ঠেকাই।
  const loadStats = async ({ silent = false } = {}) => {
    if (silent && hasActiveRequest("stats")) {
      return;
    }

    const requestId = requestIdsRef.current.stats + 1;
    requestIdsRef.current.stats = requestId;

    if (!silent) {
      controllersRef.current.stats?.abort?.();
    }
    const controller = new AbortController();
    controllersRef.current.stats = controller;

    if (!silent) {
      setStatsLoading(true);
    }

    try {
      const data = await zktecoApi("stats", { signal: controller.signal });
      if (requestIdsRef.current.stats !== requestId) {
        return;
      }

      startTransition(() => {
        setStats(
          data || {
            total_logs: 0,
            today_events: 0,
            total_users: 0,
            devices: [],
            endpoint_stats: [],
            upload_stats: {},
          }
        );
      });
    } catch (err) {
      if (err?.name !== "AbortError") {
        setError(err.message || "Failed to load dashboard stats");
      }
    } finally {
      if (controllersRef.current.stats === controller) {
        controllersRef.current.stats = null;
      }

      if (!silent && requestIdsRef.current.stats === requestId) {
        setStatsLoading(false);
      }
    }
  };

  // এক tab-এর paginated data load করে শুধু বর্তমান response state-এ বসাই।
  const loadTab = async (
    tab,
    page = pagesRef.current[tab] || 1,
    options = {}
  ) => {
    const { silent = false, nextFilters = filtersRef.current[tab] } = options;

    if (silent && hasActiveRequest(tab)) {
      return;
    }

    const requestId = requestIdsRef.current[tab] + 1;
    requestIdsRef.current[tab] = requestId;

    if (!silent) {
      controllersRef.current[tab]?.abort?.();
    }
    const controller = new AbortController();
    controllersRef.current[tab] = controller;

    if (!silent) {
      setTabLoading((current) => ({ ...current, [tab]: true }));
    }

    try {
      const data = await zktecoApi(buildTabPath(tab, page, nextFilters), {
        signal: controller.signal,
      });
      if (requestIdsRef.current[tab] !== requestId) {
        return;
      }

      startTransition(() => {
        if (tab === "events") {
          setEvents(data.events || []);
          setEventsPage(normalizePage(data));
          pagesRef.current.events = data.current_page || 1;
          return;
        }

        if (tab === "status") {
          setStates(data.states || []);
          setStatusPage(normalizePage(data));
          pagesRef.current.status = data.current_page || 1;
          return;
        }

        if (tab === "users") {
          setUsers(data.users || []);
          setUsersPage(normalizePage(data));
          pagesRef.current.users = data.current_page || 1;
          return;
        }

        setRawLogs(data.data || []);
        setRawPage(normalizePage(data));
        pagesRef.current.raw = data.current_page || 1;
      });
    } catch (err) {
      if (err?.name !== "AbortError") {
        setError(err.message || `Failed to load ${tab}`);
      }
    } finally {
      if (controllersRef.current[tab] === controller) {
        controllersRef.current[tab] = null;
      }

      if (!silent && requestIdsRef.current[tab] === requestId) {
        setTabLoading((current) => ({ ...current, [tab]: false }));
      }
    }
  };

  // Stats এবং বর্তমানে খোলা tab refresh করি, rate limit হলে polling pause করি।
  const refreshDashboard = async ({ silent = false } = {}) => {
    if (!silent) {
      setError("");
    }

    try {
      await loadStats({ silent });

      if (!mountedRef.current) {
        return;
      }

      await loadTab(
        activeTabRef.current,
        pagesRef.current[activeTabRef.current] || 1,
        { silent }
      );
    } catch (err) {
      if (isRateLimitError(err)) {
        pollPausedUntilRef.current = Date.now() + rateLimitCooldownMs(err);
        if (!silent) {
          setError("Too many requests. Auto-refresh paused briefly.");
        }
      } else if (!silent) {
        setError(err?.message || "Failed to refresh dashboard");
      }
    }
  };

  // ব্যবহারকারী পরে tab খুললে দ্রুত দেখানোর জন্য বাকি tab গুলো পেছনে load করি।
  const prefetchHiddenTabs = async () => {
    const tabsToWarm = TABS.map((tab) => tab.key).filter(
      (tabKey) => tabKey !== activeTabRef.current
    );

    for (const tabKey of tabsToWarm) {
      if (!mountedRef.current) {
        return;
      }

      await loadTab(tabKey, 1, {
        silent: true,
        nextFilters: filtersRef.current[tabKey],
      });
    }
  };

  // নির্বাচিত device-এ user sync queue করে সফল হলে dashboard reload করি।
  const syncUsers = async () => {
    if (!deviceToSync) return;
    try {
      await zktecoApi("sync-device-users", {
        method: "POST",
        body: JSON.stringify({ device_sn: deviceToSync }),
      });
      await refreshDashboard();
    } catch (err) {
      setError(err.message || "Sync failed");
    }
  };

  // Edit modal-এর form API-তে save করে সফল হলে modal বন্ধ ও data refresh করি।
  const saveEdit = async (formData) => {
    setModalSaving(true);
    try {
      await zktecoApi(`device-users/${editTarget.id}`, {
        method: "PUT",
        body: JSON.stringify(formData),
      });
      setEditTarget(null);
      await refreshDashboard();
    } catch (err) {
      setError(err.message || "Update failed");
    } finally {
      setModalSaving(false);
    }
  };

  // Confirmed delete request চালিয়ে সফল হলে user তালিকা refresh করি।
  const confirmDelete = async () => {
    setModalSaving(true);
    try {
      await zktecoApi(`device-users/${deleteTarget.id}`, { method: "DELETE" });
      setDeleteTarget(null);
      await refreshDashboard();
    } catch (err) {
      setError(err.message || "Delete failed");
    } finally {
      setModalSaving(false);
    }
  };

  // Filter state ও ref একসাথে বদলাই, যেন asynchronous loader সর্বশেষ মান পায়।
  const setFilterValue = (tab, key, value) => {
    setFilters((current) => {
      const next = {
        ...current,
        [tab]: {
          ...current[tab],
          [key]: value,
        },
      };
      filtersRef.current = next;
      return next;
    });
  };

  // নতুন filter-এ pagination প্রথম পাতায় ফিরিয়ে API query চালাই।
  const applyFilters = (tab) => {
    pagesRef.current[tab] = 1;
    loadTab(tab, 1);
  };

  // নির্বাচিত tab-এর filter default-এ ফেরত দিয়ে প্রথম page reload করি।
  const resetFilters = (tab) => {
    const next = { ...filtersRef.current, [tab]: { ...initialFilters[tab] } };
    filtersRef.current = next;
    setFilters(next);
    pagesRef.current[tab] = 1;
    loadTab(tab, 1, { nextFilters: next[tab] });
  };

  // একই column আবার চাপলে sort direction উল্টে দিই।
  const toggleSort = (tab, key) => {
    setSorts((current) => ({
      ...current,
      [tab]: {
        key,
        direction:
          current[tab].key === key && current[tab].direction === "asc"
            ? "desc"
            : "asc",
      },
    }));
  };

  // Initial data load, background polling, hidden-tab prefetch এবং cleanup সামলাই।
  useEffect(() => {
    mountedRef.current = true;

    const refreshVisibleData = () => {
      if (
        typeof document !== "undefined" &&
        document.visibilityState === "hidden"
      ) {
        return;
      }
      if (Date.now() < pollPausedUntilRef.current) {
        return;
      }

      refreshDashboard({ silent: true });
    };

    loadStats().finally(() => {
      if (!mountedRef.current) {
        return;
      }

      scheduledWorkRef.current.boot = window.setTimeout(() => {
        loadTab(
          activeTabRef.current,
          pagesRef.current[activeTabRef.current] || 1
        ).finally(() => {
          bootstrappedRef.current = true;
          scheduledWorkRef.current.prefetch = window.setTimeout(() => {
            prefetchHiddenTabs();
          }, 1200);
        });
      }, 0);
    });

    const intervalId = window.setInterval(refreshVisibleData, POLL_INTERVAL_MS);
    window.addEventListener("focus", refreshVisibleData);
    document.addEventListener("visibilitychange", refreshVisibleData);

    return () => {
      mountedRef.current = false;
      Object.values(controllersRef.current).forEach((controller) =>
        controller?.abort?.()
      );
      if (scheduledWorkRef.current.boot) {
        window.clearTimeout(scheduledWorkRef.current.boot);
      }
      if (scheduledWorkRef.current.prefetch) {
        window.clearTimeout(scheduledWorkRef.current.prefetch);
      }
      window.clearInterval(intervalId);
      window.removeEventListener("focus", refreshVisibleData);
      document.removeEventListener("visibilitychange", refreshVisibleData);
    };
  }, []);

  // Tab বদলালে বর্তমান page-এর data fetch করি।
  useEffect(() => {
    activeTabRef.current = activeTab;
    if (mountedRef.current && bootstrappedRef.current) {
      loadTab(activeTab, pagesRef.current[activeTab] || 1, { silent: false });
    }
  }, [activeTab]);

  // Default sync device না থাকলে প্রথম known device বেছে নিই।
  useEffect(() => {
    if (!deviceToSync && knownDevices.length > 0)
      setDeviceToSync(knownDevices[0]);
  }, [knownDevices, deviceToSync]);

  // API stats-কে card-এ দেখানোর label/value structure-এ রূপান্তর করি।
  const statValues = {
    devices: {
      value: (stats.devices || []).length,
      sub: `${onlineDevices} online`,
    },
    access: { value: stats.today_events || 0, sub: "events" },
    users: { value: stats.total_users || 0, sub: "registered" },
    logs: { value: stats.total_logs || 0, sub: "records" },
    heartbeat: {
      value: stats.endpoint_stats?.[0]?.last_hit
        ? timeAgo(stats.endpoint_stats[0].last_hit)
        : "—",
      sub: "last activity",
      small: true,
    },
  };

  const endpointStats = stats.endpoint_stats || [];
  const endpointMax = Math.max(
    1,
    ...endpointStats.map((item) => Number(item.cnt || 0))
  );
  const donut = donutStyleFrom(stats.upload_stats || {});
  const light = embedded && !isDark;

  const cardShell = light
    ? "rounded-2xl bg-white border border-slate-200 shadow-sm"
    : "rounded-2xl bg-[#1c2b32] border border-[#30434a] shadow-sm";
  const headingText = light ? "text-slate-700" : "text-slate-200";
  const dimText = light ? "text-slate-500" : "text-slate-400";
  const bodyText = light ? "text-slate-800" : "text-slate-100";
  const rowHover = light ? "hover:bg-slate-50" : "hover:bg-[#24383f]";
  const currentTabLoading = tabLoading[activeTab];
  const loading = statsLoading || currentTabLoading || modalSaving;
  const filterInputCls = light
    ? "h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
    : "h-10 rounded-lg border border-[#40545a] bg-[#19262d] px-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500";
  const filterButtonCls = light
    ? "h-10 px-4 rounded-lg bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 transition-colors"
    : "h-10 px-4 rounded-lg bg-teal-700 text-white text-sm font-semibold hover:bg-teal-600 transition-colors";
  const filterGhostButtonCls = light
    ? "h-10 px-4 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors"
    : "h-10 px-4 rounded-lg border border-[#40545a] bg-[#19262d] text-slate-200 text-sm font-medium hover:bg-[#24383f] transition-colors";

  // Device status event-গুলোকে একই row shape-এ flatten করি।
  const statusRows = useMemo(
    () =>
      states.flatMap((state) =>
        (state.entries || []).map((entry, index) => ({
          key: `${state.id}-${index}`,
          time: entry.time || state.recorded_at,
          device_sn: state.device_sn,
          sensor: entry.sensor,
          relay: entry.relay,
          door: entry.door,
          alarm: entry.alarm,
        }))
      ),
    [states]
  );

  // প্রতিটি tab-এর rows নির্বাচিত column ও direction অনুযায়ী sort করি।
  const displayedEvents = useMemo(
    () =>
      sortRows(events, sorts.events, {
        time: (row) => row.time,
        pin: (row) => Number(row.pin || 0),
        event_label: (row) => row.event_label,
        event_category: (row) => row.event_category,
        door: (row) => row.door,
        in_out: (row) => row.in_out,
        verify_label: (row) => row.verify_label,
      }),
    [events, sorts.events]
  );

  const displayedStatusRows = useMemo(
    () =>
      sortRows(statusRows, sorts.status, {
        time: (row) => row.time,
        device_sn: (row) => row.device_sn,
        sensor: (row) => row.sensor,
        relay: (row) => row.relay,
        door: (row) => row.door,
        alarm: (row) => row.alarm,
      }),
    [statusRows, sorts.status]
  );

  const displayedUsers = useMemo(
    () =>
      sortRows(users, sorts.users, {
        device_sn: (row) => row.device_sn,
        pin: (row) => Number(row.pin || 0),
        name: (row) => row.employee?.name || row.name,
        privilege: (row) => row.privilege,
        synced_at: (row) => row.synced_at,
        sync_status: (row) => row.sync_status,
      }),
    [users, sorts.users]
  );

  const displayedRawLogs = useMemo(
    () =>
      sortRows(rawLogs, sorts.raw, {
        created_at: (row) => row.created_at,
        endpoint: (row) => row.endpoint,
        method: (row) => row.method,
        device_sn: (row) => row.device_sn,
        ip: (row) => row.ip,
        traffic_type: (row) => row.traffic_label || row.traffic_type,
      }),
    [rawLogs, sorts.raw]
  );

  // Tab panels-কে বর্তমান data, filter state ও action callback দিই।
  const dashboardTabModel = {
    activeTab,
    applyFilters,
    bodyText,
    currentTabLoading,
    dimText,
    displayedEvents,
    displayedRawLogs,
    displayedStatusRows,
    displayedUsers,
    eventsPage,
    filterButtonCls,
    filterGhostButtonCls,
    filterInputCls,
    filters,
    knownDevices,
    light,
    loadTab,
    rawPage,
    resetFilters,
    rowHover,
    setDeleteTarget,
    setEditTarget,
    setFilterValue,
    sorts,
    statusPage,
    tabLoading,
    toggleSort,
    usersPage,
  };

  return {
    activeTab,
    bodyText,
    cardShell,
    confirmDelete,
    dashboardTabModel,
    deleteTarget,
    deviceToSync,
    dimText,
    donut,
    editTarget,
    endpointMax,
    endpointStats,
    error,
    eventsPage,
    headingText,
    knownDevices,
    light,
    loading,
    modalSaving,
    refreshDashboard,
    saveEdit,
    setActiveTab,
    setDeleteTarget,
    setDeviceToSync,
    setEditTarget,
    setError,
    statValues,
    stats,
    syncUsers,
    usersPage,
  };
}
