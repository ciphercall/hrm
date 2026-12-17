import { toast } from "react-toastify";

// Reason codes returned by the device platform (attendance.ciphercall.dev) for a
// device that did not take an employee approve/terminate change.
const REASON_LABELS = {
  offline: "device offline",
  not_linked: "device not linked",
  missing_profile: "device has no serial",
  unsupported: "unsupported device",
  queue_error: "command could not be queued",
  device_removed: "device removed",
  expired: "retries exhausted",
  device_service_unreachable: "device service unreachable",
  device_service_rejected: "device service rejected the update",
  disabled: "device sync disabled",
  no_base_url: "device service not configured",
  no_devices: "no approved device",
  no_employees: "employee not resolved",
  invalid_employee: "employee not resolved",
  device_sync_failed: "device sync failed",
  duplicate_request: "already applied",
};

export function describeDeviceReason(reason) {
  if (!reason) return "";
  return REASON_LABELS[reason] || String(reason).replaceAll("_", " ");
}

/**
 * Turns the API's `device_sync` block into one toast line:
 * "3/4 device(s) updated · Pending: VGU… (device offline)".
 */
export function summarizeDeviceSync(deviceSync) {
  if (!deviceSync) return null;

  const devices = Array.isArray(deviceSync.devices) ? deviceSync.devices : [];
  const reason = describeDeviceReason(deviceSync.reason || deviceSync.error);

  if (devices.length === 0) {
    return {
      tone: "warning",
      message: reason
        ? `Saved. Device sync pending: ${reason}. It retries automatically.`
        : "Saved. Device sync pending; it retries automatically.",
    };
  }

  const updated = devices.filter((device) => device.status === "updated");
  const pending = devices.filter((device) => device.status !== "updated");
  const parts = [];

  if (updated.length > 0) {
    parts.push(`Updated: ${updated.map((device) => device.device_name).join(", ")}`);
  }

  if (pending.length > 0) {
    parts.push(
      `Pending: ${pending
        .map(
          (device) =>
            `${device.device_name} (${describeDeviceReason(device.reason) || "not updated"})`
        )
        .join(", ")} — retries automatically`
    );
  }

  return {
    tone: pending.length > 0 ? "warning" : "success",
    message: `${updated.length}/${devices.length} device(s) updated · ${parts.join(" · ")}`,
  };
}

/** Shows the device outcome toast and returns the summary for the dialog text. */
export function toastDeviceSync(deviceSync) {
  const summary = summarizeDeviceSync(deviceSync);
  if (!summary) return null;

  const options = { autoClose: summary.tone === "warning" ? 12000 : 5000 };
  if (summary.tone === "warning") {
    toast.warning(summary.message, options);
  } else {
    toast.success(summary.message, options);
  }

  return summary;
}
