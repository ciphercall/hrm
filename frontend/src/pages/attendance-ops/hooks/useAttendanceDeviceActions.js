import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import createAppAlert from "@/components/ui/createAppAlert";
import confirmApprovalDecision from "@/components/ui/confirmApprovalDecision";
import AttendanceDeviceIntegrationService from "@/services/integration/AttendanceDeviceIntegrationService";
import {
  deviceName,
  allowedStatuses,
  validateDeviceSector,
  text,
} from "../deviceFields";

const service = new AttendanceDeviceIntegrationService();

// Device row selection, approval dialog এবং status/action flow পরিচালনা করে।
export default function useAttendanceDeviceActions({
  rows,
  sectors,
  load,
  actionRunning,
}) {
  const [selected, setSelected] = useState(null),
    [approvalTarget, setApprovalTarget] = useState(null);
  const [approvalSector, setApprovalSector] = useState(null),
    [approvalError, setApprovalError] = useState("");
  const [busy, setBusy] = useState(false),
    mounted = useRef(false),
    reduced = useReducedMotion();
  // Async status/action শেষে component unmount হলে state update এড়ায়।
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  // Refresh শেষে selected row-টি নতুন API snapshot দিয়ে sync করে।
  useEffect(() => {
    if (selected)
      setSelected(rows.find((row) => row.id === selected.id) || null);
  }, [rows]);
  // Sector assignment approval শুরু করার সময় বর্তমান sector preselect করে।
  function startApprove(row) {
    if (!row.canApprove || actionRunning.current) return;
    actionRunning.current = true;
    setBusy(true);
    setApprovalTarget(row);
    setApprovalSector(
      sectors.find((option) => option.value === String(row.sector?.id)) || null
    );
    setApprovalError("");
  }
  // Approval dialog বন্ধ করে pending action state পরিষ্কার করে।
  function closeApproval() {
    setApprovalTarget(null);
    setApprovalSector(null);
    setApprovalError("");
    actionRunning.current = false;
    setBusy(false);
  }
  // Confirmed approve/reject/remove action API-তে পাঠিয়ে list refresh করে।
  async function runAction(row, action, sector) {
    const allowed =
      action === "approve"
        ? row.canApprove
        : action === "reject"
          ? row.canReject
          : row.canRemove;
    if (!allowed || actionRunning.current) return;
    actionRunning.current = true;
    setBusy(true);
    try {
      await confirmApprovalDecision({
        title:
          action === "approve"
            ? "Approve device"
            : action === "reject"
              ? "Reject device"
              : "Remove device",
        recordLabel: deviceName(row),
        collectRemarks: false,
        confirmText: `Yes, ${action}`,
        confirmationText:
          action === "approve"
            ? `Approve ${deviceName(row)} for ${sector.label}?`
            : action === "reject"
              ? `Reject ${deviceName(row)}?`
              : `Remove ${deviceName(row)} from the registry and keep it hidden from future auto-sync?`,
        successText: `${deviceName(row)} has been ${action === "approve" ? "approved" : action === "reject" ? "rejected" : "removed"}.`,
        onUpdate: () =>
          action === "approve"
            ? service.approve(row.id, { sectorId: Number(sector.value) })
            : action === "reject"
              ? service.reject(row.id)
              : service.remove(row.id),
        onSuccess: async () => {
          if (!(await load())) throw Error("Refresh failed");
        },
      });
    } finally {
      actionRunning.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  // Sector compatibility যাচাই করে approval request চালায়।
  function confirmApprove() {
    if (!approvalTarget || !approvalSector) return;
    const message = validateDeviceSector(
      approvalTarget,
      approvalSector.value,
      sectors,
      rows
    );
    if (message) {
      setApprovalError(message);
      return;
    }
    const row = approvalTarget,
      sector = approvalSector;
    closeApproval();
    void runAction(row, "approve", sector);
  }
  // অনুমোদিত status transition বেছে নিয়ে তার পরের action চালায়।
  async function openStatus(row) {
    if (actionRunning.current) return;
    const options = allowedStatuses(row);
    if (!options.length) return;
    actionRunning.current = true;
    setBusy(true);
    let result;
    try {
      result = await createAppAlert().fire({
        title: "Device status update",
        text: `${deviceName(row)} · Current status: ${text(row.status)}`,
        input: "select",
        inputOptions: Object.fromEntries(
          options.map((option) => [option.value, option.label])
        ),
        inputPlaceholder: "Choose status",
        inputValidator: (value) => (!value ? "Choose a status." : undefined),
        showCancelButton: true,
        confirmButtonText: "Continue",
        cancelButtonText: "Cancel",
      });
    } finally {
      actionRunning.current = false;
      if (mounted.current) setBusy(false);
    }
    if (result?.isConfirmed && mounted.current) {
      if (result.value === "approved") startApprove(row);
      else void runAction(row, "reject");
    }
  }
  // Details-এ ঢোকার সময় row বেছে scroll position উপরে নিয়ে যায়।
  function view(row) {
    setSelected(row);
    window.scrollTo({ top: 0, behavior: reduced ? "instant" : "smooth" });
  }
  return {
    selected,
    setSelected,
    approvalTarget,
    approvalSector,
    setApprovalSector,
    approvalError,
    setApprovalError,
    busy,
    reduced,
    startApprove,
    closeApproval,
    runAction,
    confirmApprove,
    openStatus,
    view,
  };
}
