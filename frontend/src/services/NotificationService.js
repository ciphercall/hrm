import ServiceBase from "./ServiceBase";
import {
  localize,
  normalizeInboxItem,
  safePath,
  validNotificationId,
  validRecordId,
} from "@/pcns/normalize";

// Backend proxy for the isolated PCNS hub (routes/pcns.php, jwt.verify api/v1).
const basePath = "/api/v1/pcns";

export {
  localize,
  normalizeInboxItem,
  safePath,
  validNotificationId,
  validRecordId,
};

export default class NotificationService extends ServiceBase {
  async request(path, method = "get", params = {}) {
    const response = await this.axios({
      url: `${basePath}/${path}`,
      method,
      [method === "get" ? "params" : "data"]: params,
      timeout: 12000,
    });
    return response.data;
  }

  getContext() {
    return this.request("context");
  }

  getInbox({ company, priority, unread, cursor, limit = 20 } = {}) {
    const params = {
      limit: Number.isInteger(Number(limit))
        ? Math.max(1, Math.min(Number(limit), 100))
        : 20,
    };
    if (company) params.company = company;
    if (priority) params.priority = priority;
    if (unread) params.unread = 1;
    if (cursor) params.cursor = cursor;
    return this.request("inbox", "get", params);
  }

  getUnreadCount() {
    return this.request("inbox/unread-count");
  }

  markAsRead(id) {
    const clean = validNotificationId(id);
    if (!clean) throw new TypeError("Invalid notification ID");
    return this.request(`inbox/${clean}/read`, "patch");
  }

  markAllAsRead({ company, priority, unread } = {}) {
    const params = {};
    if (company) params.company = company;
    if (priority) params.priority = priority;
    if (unread) params.unread = 1;
    return this.request("inbox/read-all", "post", params);
  }

  resolveLink(route_key, record_id) {
    const clean = validRecordId(record_id);
    if (!clean || !route_key) throw new TypeError("Invalid notification link");
    return this.request("inbox/resolve", "get", {
      route_key,
      record_id: clean,
    });
  }

  getSocketToken() {
    return this.request("socket-token");
  }

  authorizeSocket(socket_id, token) {
    return this.request("socket-authorize", "post", { socket_id, token });
  }

  getRules() {
    return this.request("rules");
  }

  saveRule(payload, id = null) {
    return this.request(
      id ? `rules/${id}` : "rules",
      id ? "patch" : "post",
      payload,
    );
  }

  previewRule(id, record_id) {
    return this.request(`rules/${id}/preview`, "post", { record_id });
  }
}

export const pcns = new NotificationService();
// Demo inbox unless the build explicitly opts into the live proxy.
export const live = import.meta.env.VITE_PCNS_ENABLED === "true";
export const inboxItem = normalizeInboxItem;
