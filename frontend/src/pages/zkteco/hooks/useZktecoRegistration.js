import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";
import { zktecoApi } from "../zktecoApi";
import useDarkMode from "@/hooks/useDarkMode";
import { isRateLimitError } from "@/utils/rateLimit";

const initialForm = {
  sectorId: "",
  device_sn: "",
  employeeId: "",
  privilege: 0,
  card_no: "",
  group_id: 1,
  disabled: false,
  device_password: "",
};

// Registration form-এর state, API workflow এবং command status side effect আলাদা hook-এ রাখি.
export default function useZktecoRegistration(embedded) {
  const [isDark] = useDarkMode();
  const [form, setForm] = useState(initialForm);
  const [sectorOptions, setSectorOptions] = useState([]);
  const [devices, setDevices] = useState([]);
  const [employeeOptions, setEmployeeOptions] = useState([]);
  const [employeeLoading, setEmployeeLoading] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState({
    total_users: 0,
    pending_commands: 0,
    sent_commands: 0,
    acked_commands: 0,
  });
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [statusText, setStatusText] = useState("");
  const [statusPhase, setStatusPhase] = useState("idle");
  const [statusError, setStatusError] = useState("");
  const [registered, setRegistered] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const pollRef = useRef(null);
  const pollAttemptsRef = useRef(0);
  const formCardRef = useRef(null);
  const employeeSearchTimerRef = useRef(null);

  // Registration summary counters API থেকে load করি.
  const loadStats = async () => {
    const data = await zktecoApi("registration-stats");
    setStats(data || {});
  };

  // Sector/device options load করে আগের selection বৈধ থাকলে ধরে রাখি.
  const loadRegistrationOptions = async () => {
    const data = await zktecoApi("registration-options");
    const sectors = (data.sectors || []).map((sector) => ({
      value: sector.id,
      label: sector.label || sector.name,
      sector,
    }));
    const list = data.devices || [];
    setSectorOptions(sectors);
    setDevices(list);
    setForm((prev) => {
      const sectorStillExists = sectors.some(
        (item) => String(item.value) === String(prev.sectorId)
      );
      const deviceStillExists = list.some(
        (item) =>
          item.deviceIdentifier === prev.device_sn &&
          String(item.sectorId) === String(prev.sectorId)
      );

      return {
        ...prev,
        sectorId: sectorStillExists ? prev.sectorId : "",
        device_sn: deviceStillExists ? prev.device_sn : "",
      };
    });
  };

  // নির্বাচিত sector ও typed search অনুযায়ী employee option আনি.
  const loadEmployees = async (query = "", sectorId = form.sectorId) => {
    if (!sectorId) {
      setEmployeeOptions([]);
      return [];
    }

    setEmployeeLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("sectorId", sectorId);
      if (query) {
        params.set("q", query);
      }

      const data = await zktecoApi(`employee-options?${params.toString()}`);
      const options = (data.employees || []).map((employee) => ({
        value: employee.id,
        label: employee.label,
        employee,
      }));
      setEmployeeOptions(options);
      return options;
    } finally {
      setEmployeeLoading(false);
    }
  };

  // Device registration তালিকা নতুন করে load করি.
  const loadUsers = async () => {
    const data = await zktecoApi("device-users-list");
    setUsers(data.users || []);
  };

  // Page-এর counters, options, user list ও employee list একসাথে refresh করি.
  const refreshAll = async () => {
    try {
      setStatusError("");
      await Promise.all([
        loadStats(),
        loadRegistrationOptions(),
        loadUsers(),
        loadEmployees("", form.sectorId),
      ]);
    } catch (err) {
      setStatusPhase("error");
      setStatusError(err.message || "Failed to load data");
    }
  };

  const stopPolling = () => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
    pollAttemptsRef.current = 0;
  };

  // Device command-এর acknowledgement poll করে status ও timeout সামলাই.
  const pollCommandStatus = (deviceSn, pin) => {
    stopPolling();
    pollAttemptsRef.current = 0;
    pollRef.current = setInterval(async () => {
      try {
        pollAttemptsRef.current += 1;
        const data = await zktecoApi(`command-status/${deviceSn}/${pin}`);
        const summary = data.summary || {};
        const pending = Number(summary.pending || 0);
        const sent = Number(summary.sent || 0);
        const acked = Number(summary.acked || 0);
        const failed = Number(summary.failed || 0);

        setStatusText(
          `Pending: ${pending}, Sent: ${sent}, Acked: ${acked}, Failed: ${failed}`
        );

        if (failed > 0) {
          setStatusPhase("error");
          setStatusError(
            "One or more commands failed. Please retry sync for this user."
          );
          stopPolling();
          await refreshAll();
          return;
        }

        if (acked > 0 || (pending === 0 && sent === 0)) {
          setStatusPhase("completed");
          setStatusText(
            `Completed ✓ Pending: ${pending}, Sent: ${sent}, Acked: ${acked}, Failed: ${failed}`
          );
          stopPolling();
          await refreshAll();
          return;
        }

        if (pollAttemptsRef.current % 3 === 0) {
          const usersData = await zktecoApi(
            "device-users-list?page=1&per_page=200"
          );
          const list = usersData.users || [];
          const matched = list.find(
            (user) =>
              String(user.device_sn) === String(deviceSn) &&
              String(user.pin) === String(pin)
          );
          if (
            matched &&
            (matched.sync_status === "synced" ||
              matched.sync_status === "syncing")
          ) {
            setStatusPhase("completed");
            setStatusText(
              `Completed ✓ User is now ${matched.sync_status} on device ${deviceSn}.`
            );
            stopPolling();
            await refreshAll();
            return;
          }
        }

        if (pollAttemptsRef.current >= 60) {
          setStatusPhase("error");
          setStatusText(
            "Timed out while waiting for acknowledgement. User may still be created on device; click Refresh to confirm."
          );
          stopPolling();
          await refreshAll();
        }
      } catch (err) {
        if (isRateLimitError(err)) {
          setStatusPhase("error");
          setStatusError(
            "Too many requests while checking sync status. Auto-poll paused — click Refresh later."
          );
          stopPolling();
          return;
        }
        if (pollAttemptsRef.current >= 60) {
          setStatusPhase("error");
          setStatusText(
            "Unable to verify command status right now. Please click Refresh to re-check."
          );
          stopPolling();
        }
      }
    }, 3000);
  };

  // Form validate করে registration/update পাঠাই এবং command status polling শুরু করি.
  const onSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setStatusPhase("idle");
    setStatusError("");
    try {
      if (!editingId && !form.employeeId) {
        throw new Error("Select an employee first.");
      }
      if (!form.sectorId) {
        throw new Error("Select a sector first.");
      }
      if (!form.device_sn) {
        throw new Error("Select an approved device for the chosen sector.");
      }
      if (
        !editingId &&
        selectedEmployee?.employee?.currentDeviceIdentifier &&
        String(selectedEmployee.employee.currentDeviceIdentifier) ===
          String(form.device_sn)
      ) {
        throw new Error(
          `This employee is already registered on ${selectedEmployee.employee.currentDeviceName || "the selected device"}. Use Edit from the device users table if you need to sync changes again.`
        );
      }

      const payload = {
        sectorId: Number(form.sectorId),
        device_sn: form.device_sn,
        employeeId: Number(form.employeeId),
        privilege: Number(form.privilege),
        card_no: form.card_no.trim(),
        group_id: Number(form.group_id),
        disabled: !!form.disabled,
        device_password: form.device_password.trim(),
      };

      let response;
      if (editingId) {
        response = await zktecoApi(`device-users/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        response = await zktecoApi("register-user", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }

      // Both endpoints return { user }, but tolerate a bare payload so an older
      // response shape cannot leave the form waiting on an undefined PIN.
      const userInfo = response?.user || response || payload;
      const pollPin = userInfo.pin ?? userInfo.employee_id ?? payload.employeeId;
      const pollDevice = userInfo.device_sn || payload.device_sn;

      setRegistered(userInfo);
      setStatusPhase("waiting");
      setStatusText("Command queued. Waiting for device acknowledgement...");

      if (pollPin && pollDevice) {
        pollCommandStatus(pollDevice, pollPin);
      } else {
        setStatusPhase("error");
        setStatusError(
          "Registration was submitted but the device command could not be tracked. Click Refresh to confirm."
        );
      }
      setEditingId(null);
      setSelectedEmployee(null);
      setForm((prev) => ({
        ...initialForm,
        sectorId: prev.sectorId,
        device_sn: prev.device_sn,
      }));
      await refreshAll();
    } catch (err) {
      toast.error(err.message || "Submission failed");
      setStatusPhase("error");
      setStatusError(err.message || "Submission failed");
    } finally {
      setSubmitting(false);
    }
  };

  // নির্বাচিত device-এর user sync queue করি এবং status refresh করি.
  const syncFromDevice = async () => {
    if (!form.device_sn) return;
    try {
      await zktecoApi("sync-device-users", {
        method: "POST",
        body: JSON.stringify({ device_sn: form.device_sn }),
      });
      setStatusPhase("idle");
      setStatusText("Device user sync queued. Waiting for device response...");
      await refreshAll();
    } catch (err) {
      setStatusPhase("error");
      setStatusError(err.message || "Failed to queue sync");
    }
  };

  // নির্বাচিত device user-এর মান form-এ বসিয়ে form card-এ scroll করি.
  const startEdit = (user) => {
    setEditingId(user.id);
    const employee = user.employee
      ? {
          value: user.employee.id,
          label: `${user.employee.name} (${user.employee.emp_id || user.employee.id})`,
          employee: user.employee,
        }
      : null;

    setSelectedEmployee(employee);
    setForm({
      sectorId: String(user.sectorId || ""),
      device_sn: user.device_sn || "",
      employeeId: String(
        user.employeeId || user.employee?.id || user.pin || ""
      ),
      privilege: Number(user.privilege ?? user.privilege_code ?? 0),
      card_no: user.card_no || user.card || "",
      group_id: Number(user.group_id ?? user.group ?? 1),
      disabled: !!user.disabled,
      device_password: "",
    });

    setTimeout(() => {
      if (formCardRef.current) {
        formCardRef.current.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }
    }, 0);
  };

  // Edit mode বন্ধ করে default form মান ফেরত দিই.
  const cancelEdit = () => {
    setEditingId(null);
    setSelectedEmployee(null);
    setForm((prev) => ({
      ...initialForm,
      sectorId: prev.sectorId,
      device_sn: prev.device_sn,
    }));
  };

  const deleteUser = async (user) => {
    setDeleteTarget(user);
  };

  // Delete confirm হলে app record মুছে device user list refresh করি.
  const confirmDeleteUser = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await zktecoApi(`device-users/${deleteTarget.id}`, { method: "DELETE" });
      setDeleteTarget(null);
      await refreshAll();
    } catch (err) {
      setStatusError(err.message || "Failed to delete user");
    } finally {
      setDeleting(false);
    }
  };

  // প্রথমবার data load করি এবং component unmount-এ polling বন্ধ করি.
  useEffect(() => {
    refreshAll();
    return () => stopPolling();
  }, []);

  const filteredDeviceOptions = useMemo(
    () =>
      devices
        .filter((device) => String(device.sectorId) === String(form.sectorId))
        .map((device) => ({
          value: device.deviceIdentifier,
          label: device.label || device.deviceName || device.deviceIdentifier,
          device,
        })),
    [devices, form.sectorId]
  );
  const selectedSectorOption = useMemo(
    () =>
      sectorOptions.find(
        (option) => String(option.value) === String(form.sectorId)
      ) || null,
    [sectorOptions, form.sectorId]
  );
  const selectedDeviceOption = useMemo(
    () =>
      filteredDeviceOptions.find((option) => option.value === form.device_sn) ||
      null,
    [filteredDeviceOptions, form.device_sn]
  );
  const filteredUsers = useMemo(
    () =>
      users.filter((u) => {
        if (form.device_sn) {
          return u.device_sn === form.device_sn;
        }

        if (form.sectorId) {
          return String(u.sectorId) === String(form.sectorId);
        }

        return true;
      }),
    [users, form.device_sn, form.sectorId]
  );
  const light = embedded && !isDark;

  const inputCls = light
    ? "w-full px-3 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-900 text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-300 transition-all"
    : "w-full px-3 py-2.5 rounded-xl bg-[#19262d] border border-[#40545a] text-white text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 transition-all";

  const selectStyles = {
    control: (base, state) => ({
      ...base,
      minHeight: 46,
      borderRadius: 12,
      backgroundColor: light ? "#ffffff" : "#19262d",
      borderColor: state.isFocused ? "#14b8a6" : light ? "#cbd5e1" : "#40545a",
      boxShadow: "none",
      ":hover": {
        borderColor: state.isFocused
        ? "#14b8a6"
          : light
            ? "#94a3b8"
            : "#587078",
      },
    }),
    menu: (base) => ({
      ...base,
      backgroundColor: light ? "#ffffff" : "#19262d",
      border: light ? "1px solid #e2e8f0" : "1px solid #40545a",
      overflow: "hidden",
      zIndex: 20,
    }),
    option: (base, state) => ({
      ...base,
      backgroundColor: state.isFocused
        ? light
          ? "#eff6ff"
          : "#28434a"
        : "transparent",
      color: light ? "#0f172a" : "#e2e8f0",
      cursor: "pointer",
    }),
    singleValue: (base) => ({
      ...base,
      color: light ? "#0f172a" : "#ffffff",
    }),
    input: (base) => ({
      ...base,
      color: light ? "#0f172a" : "#ffffff",
    }),
    placeholder: (base) => ({
      ...base,
      color: light ? "#94a3b8" : "#7f96b5",
    }),
  };

  return {
    isDark,
    form,
    setForm,
    sectorOptions,
    devices,
    employeeOptions,
    setEmployeeOptions,
    employeeLoading,
    setEmployeeLoading,
    selectedEmployee,
    setSelectedEmployee,
    users,
    stats,
    submitting,
    editingId,
    setEditingId,
    statusText,
    statusPhase,
    statusError,
    setStatusError,
    registered,
    deleteTarget,
    setDeleteTarget,
    deleting,
    pollRef,
    pollAttemptsRef,
    formCardRef,
    employeeSearchTimerRef,
    loadStats,
    loadRegistrationOptions,
    loadEmployees,
    loadUsers,
    refreshAll,
    stopPolling,
    pollCommandStatus,
    onSubmit,
    syncFromDevice,
    startEdit,
    cancelEdit,
    deleteUser,
    confirmDeleteUser,
    filteredDeviceOptions,
    selectedSectorOption,
    selectedDeviceOption,
    filteredUsers,
    light,
    inputCls,
    selectStyles,
  };
}
