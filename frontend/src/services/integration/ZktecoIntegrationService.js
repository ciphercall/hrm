import { zktecoIntegrationFetch } from "./IntegrationApiClient";

export function timeAgo(dt) {
  if (!dt) return "-";
  const d = new Date(dt);
  if (Number.isNaN(d.getTime())) return String(dt);
  const sec = Math.floor((Date.now() - d.getTime()) / 1000);
  if (sec < 60) return `${sec}s ago`;
  if (sec < 3600) return `${Math.floor(sec / 60)}m ago`;
  if (sec < 86400) return `${Math.floor(sec / 3600)}h ago`;
  return `${Math.floor(sec / 86400)}d ago`;
}

class ZktecoIntegrationService {
  stats(options = {}) {
    return zktecoIntegrationFetch("stats", options);
  }

  accessEvents(query = "", options = {}) {
    return zktecoIntegrationFetch(
      `access-events?${query.replace(/^\?/, "")}`,
      options
    );
  }

  deviceStatus(query = "", options = {}) {
    return zktecoIntegrationFetch(
      `device-status?${query.replace(/^\?/, "")}`,
      options
    );
  }

  users(query = "", options = {}) {
    return zktecoIntegrationFetch(`users?${query.replace(/^\?/, "")}`, options);
  }

  rawLogs(query = "", options = {}) {
    return zktecoIntegrationFetch(
      `raw-logs?${query.replace(/^\?/, "")}`,
      options
    );
  }

  registrationStats(options = {}) {
    return zktecoIntegrationFetch("registration-stats", options);
  }

  registrationOptions(options = {}) {
    return zktecoIntegrationFetch("registration-options", options);
  }

  employeeOptions(query = "", options = {}) {
    return zktecoIntegrationFetch(
      `employee-options?${query.replace(/^\?/, "")}`,
      options
    );
  }

  deviceUsersList(query = "", options = {}) {
    const suffix = query ? `?${query.replace(/^\?/, "")}` : "";
    return zktecoIntegrationFetch(`device-users-list${suffix}`, options);
  }

  commandStatus(deviceSn, pin, options = {}) {
    return zktecoIntegrationFetch(`command-status/${deviceSn}/${pin}`, options);
  }

  registerUser(payload, options = {}) {
    return zktecoIntegrationFetch("register-user", {
      method: "POST",
      body: JSON.stringify(payload),
      ...options,
    });
  }

  syncDeviceUsers(payload, options = {}) {
    return zktecoIntegrationFetch("sync-device-users", {
      method: "POST",
      body: JSON.stringify(payload),
      ...options,
    });
  }

  updateDeviceUser(id, payload, options = {}) {
    return zktecoIntegrationFetch(`device-users/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
      ...options,
    });
  }

  deleteDeviceUser(id, options = {}) {
    return zktecoIntegrationFetch(`device-users/${id}`, {
      method: "DELETE",
      ...options,
    });
  }

  /** Backward-compatible helper used by dashboard tab loader. */
  api(path, options = {}) {
    return zktecoIntegrationFetch(path, options);
  }
}

const zktecoIntegrationService = new ZktecoIntegrationService();

export default zktecoIntegrationService;

export async function zktecoApi(path, options = {}) {
  return zktecoIntegrationService.api(path, options);
}

export { attendanceApiBase } from "./attendanceApiBase";
