import { useCallback, useEffect, useMemo, useState } from "react";

const STORAGE_PREFIX = "pphl:notification-read";
const UPDATE_EVENT = "pphl:notification-read-updated";

// Mirrors the backend's PCNS_APP_CODE so the demo payloads use the same
// event_key prefix as this generalized instance ("hrm_demo").
const APP_CODE = "hrm_demo";

const demoEvents = [
  {
    event_key: `${APP_CODE}.leave.submitted`,
    label: "Leave request submitted",
    default_priority: "normal",
    placeholders: [
      "{id}",
      "{employee_name}",
      "{emp_code}",
      "{leave_type}",
      "{start_date}",
      "{end_date}",
      "{days}",
    ],
    condition_fields: {},
    recipient_kinds: ["supervisor", "role", "user", "requester", "approver"],
    reminder_allowed: true,
  },
  {
    event_key: `${APP_CODE}.leave.approved`,
    label: "Leave request approved",
    default_priority: "normal",
    placeholders: [
      "{id}",
      "{employee_name}",
      "{emp_code}",
      "{leave_type}",
      "{start_date}",
      "{end_date}",
      "{days}",
    ],
    condition_fields: {},
    recipient_kinds: ["role", "user", "requester", "approver"],
    reminder_allowed: false,
  },
  {
    event_key: `${APP_CODE}.employee.document_expiring`,
    label: "Employee document expiring",
    default_priority: "high",
    placeholders: [
      "{id}",
      "{employee_name}",
      "{emp_code}",
      "{doc_type}",
      "{doc_no}",
      "{expiry_date}",
      "{days_remaining}",
    ],
    condition_fields: {},
    recipient_kinds: ["role", "user", "requester", "approver"],
    reminder_allowed: false,
  },
  {
    event_key: `${APP_CODE}.payroll.approved`,
    label: "Payroll approved",
    default_priority: "normal",
    placeholders: [
      "{id}",
      "{employee_name}",
      "{emp_code}",
      "{month}",
      "{net_pay}",
    ],
    condition_fields: {},
    recipient_kinds: ["role", "user", "requester", "approver"],
    reminder_allowed: false,
  },
  {
    event_key: `${APP_CODE}.probation.ending`,
    label: "Probation ending",
    default_priority: "high",
    placeholders: [
      "{id}",
      "{employee_name}",
      "{emp_code}",
      "{joining_date}",
      "{probation_end}",
      "{days_remaining}",
    ],
    condition_fields: {},
    recipient_kinds: ["role", "user", "requester", "approver"],
    reminder_allowed: false,
  },
];

const demoRows = [
  {
    id: "demo-leave-submitted",
    event: `${APP_CODE}.leave.submitted`,
    title: { en: "Leave request submitted", bn: "ছুটির আবেদন জমা হয়েছে" },
    body: {
      en: "Rahim Uddin (E-001) requested 2 day(s) of Casual Leave.",
      bn: "রহিম উদ্দিন (E-001) ২ দিনের নৈমিত্তিক ছুটির আবেদন করেছেন।",
    },
    priority: "normal",
  },
  {
    id: "demo-document-expiring",
    event: `${APP_CODE}.employee.document_expiring`,
    title: {
      en: "Employee document expiring",
      bn: "কর্মীর ডকুমেন্টের মেয়াদ শেষ হচ্ছে",
    },
    body: {
      en: "A passport document expires within 30 days.",
      bn: "একটি পাসপোর্ট ডকুমেন্টের মেয়াদ ৩০ দিনের মধ্যে শেষ হবে।",
    },
    priority: "high",
  },
  {
    id: "demo-payroll-approved",
    event: `${APP_CODE}.payroll.approved`,
    title: { en: "Payroll approved", bn: "বেতন অনুমোদিত" },
    body: {
      en: "Payroll for January has been approved.",
      bn: "জানুয়ারি মাসের বেতন অনুমোদিত হয়েছে।",
    },
    priority: "normal",
  },
  {
    id: "demo-probation-ending",
    event: `${APP_CODE}.probation.ending`,
    title: { en: "Probation ending", bn: "চাকরির প্রেষণকাল শেষ হচ্ছে" },
    body: {
      en: "Probation of an employee ends this week.",
      bn: "একজন কর্মীর প্রেষণকাল এই সপ্তাহে শেষ হবে।",
    },
    priority: "high",
  },
];

const normalize = (value) =>
  String(value ?? "")
    .trim()
    .toLowerCase();

const getUserIdentity = (user) =>
  user?.userId ||
  user?.id ||
  user?.employeeId ||
  user?.employee?.employeeId ||
  user?.email ||
  user?.username ||
  "anonymous";

const readStoredIds = (storageKey) => {
  try {
    return JSON.parse(localStorage.getItem(storageKey) || "[]");
  } catch {
    return [];
  }
};

const useDemoNotifications = (user) => {
  const storageKey = `${STORAGE_PREFIX}:${normalize(getUserIdentity(user))}`;
  const [readIds, setReadIds] = useState(() => readStoredIds(storageKey));

  useEffect(() => {
    setReadIds(readStoredIds(storageKey));
  }, [storageKey]);

  useEffect(() => {
    const syncReadState = (event) => {
      if (event.type === "storage" && event.key !== storageKey) return;
      if (event.type === UPDATE_EVENT && event.detail !== storageKey) return;
      setReadIds(readStoredIds(storageKey));
    };
    window.addEventListener("storage", syncReadState);
    window.addEventListener(UPDATE_EVENT, syncReadState);
    return () => {
      window.removeEventListener("storage", syncReadState);
      window.removeEventListener(UPDATE_EVENT, syncReadState);
    };
  }, [storageKey]);

  const persistReadIds = useCallback(
    (nextIds) => {
      const uniqueIds = [...new Set(nextIds.map(String))];
      localStorage.setItem(storageKey, JSON.stringify(uniqueIds));
      setReadIds(uniqueIds);
      window.dispatchEvent(new CustomEvent(UPDATE_EVENT, { detail: storageKey }));
    },
    [storageKey],
  );

  const notifications = useMemo(
    () =>
      demoRows.map((row) => ({
        ...row,
        title: { ...row.title },
        body: { ...row.body },
        unread: !readIds.includes(row.id),
        createdAt: new Date().toISOString(),
        routeKey: null,
        recordId: null,
      })),
    [readIds],
  );

  const markAsRead = useCallback(
    async (id) => {
      const normalizedId = String(id);
      if (!readIds.includes(normalizedId)) {
        persistReadIds([...readIds, normalizedId]);
      }
    },
    [persistReadIds, readIds],
  );

  const markAllAsRead = useCallback(async () => {
    persistReadIds(notifications.map((notification) => notification.id));
  }, [persistReadIds, notifications]);

  return {
    enabled: false,
    notifications,
    unreadCount: notifications.filter((notification) => notification.unread).length,
    loading: false,
    error: false,
    nextCursor: null,
    context: {
      enabled: false,
      sandbox: true,
      manage: false,
      companies: [],
      events: demoEvents,
    },
    revision: 0,
    refresh: () => {},
    markAsRead,
    markAllAsRead,
    open: async () => {},
  };
};

export default useDemoNotifications;
