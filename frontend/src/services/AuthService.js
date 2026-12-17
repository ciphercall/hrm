// AuthService.js

import { jwtDecode } from "jwt-decode";
import ServiceBase, {
  applyAuthHeader,
  clearAuthStorage,
  ensureFreshToken,
  seedActivityTime,
} from "./ServiceBase";
import dayjs from "dayjs";
import { getLoginErrorMessage } from "./loginError";

const ACTIVITY_EVENTS = ["mousemove", "keydown", "click"];
let activityListenersAttached = false;
let proactiveRefreshTimer = null;
let latestActivityTime = 0;
let activityStorageAt = 0;
const ACTIVITY_WRITE_INTERVAL_MS = 10_000;

function flushActivityTime() {
  if (!latestActivityTime) return;
  localStorage.setItem("lastActivityTime", String(latestActivityTime));
  activityStorageAt = Date.now();
}

function resetActivityTime() {
  latestActivityTime = Date.now();
  if (latestActivityTime - activityStorageAt >= ACTIVITY_WRITE_INTERVAL_MS) {
    flushActivityTime();
  }
}

function ensureActivityListeners() {
  if (activityListenersAttached || typeof window === "undefined") {
    return;
  }
  activityListenersAttached = true;
  window.addEventListener("pagehide", flushActivityTime);
  window.addEventListener("visibilitychange", flushActivityTime);
  ACTIVITY_EVENTS.forEach((event) => {
    window.addEventListener(event, resetActivityTime, { passive: true });
  });
}

class AuthService extends ServiceBase {
  constructor() {
    super();
    this.inactivityLimit = 60 * 60 * 1000; // 60 minutes
    ensureActivityListeners();
  }

  async login(payload) {
    try {
      const url = `${this.baseURL}/api/v1/a/login`;
      const res = await this.axios.post(url, payload, {
        ...this.multipartConfig,
        skipAuthRefresh: true,
        skipErrorToast: true,
      });
      return res?.data;
    } catch (err) {
      const error = new Error(getLoginErrorMessage(err));
      error.loginErrorMessage = error.message;
      throw error;
    }
  }

  async register(payload) {
    try {
      const url = `${this.baseURL}/api/v1/register`;
      const res = await this.axios.post(url, payload);
      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async getCurrentUser() {
    try {
      const url = `${this.baseURL}/api/v1/get-my-info`;
      const res = await this.axios.get(url);
      return res?.data?.user;
    } catch (err) {
      throw err;
    }
  }

  persistSession(token) {
    const now = Date.now();
    localStorage.setItem("token", token);
    localStorage.setItem("loginTime", String(now));
    seedActivityTime();
    applyAuthHeader(token);
  }

  clearSession() {
    latestActivityTime = 0;
    activityStorageAt = 0;
    clearAuthStorage();
  }

  startProactiveRefresh() {
    if (proactiveRefreshTimer) {
      return;
    }
    proactiveRefreshTimer = window.setInterval(() => {
      ensureFreshToken().catch(() => {});
    }, 60 * 1000);
    ensureFreshToken().catch(() => {});
  }

  stopProactiveRefresh() {
    if (proactiveRefreshTimer) {
      window.clearInterval(proactiveRefreshTimer);
      proactiveRefreshTimer = null;
    }
  }

  // Validate the token and check for user inactivity
  validateToken() {
    try {
      const token = localStorage.getItem("token");
      const loginTime = localStorage.getItem("loginTime");
      const lastActivityTime = Math.max(
        parseInt(localStorage.getItem("lastActivityTime") || "0", 10),
        latestActivityTime
      );

      if (!token || !loginTime) return false;

      const currentTime = Date.now();
      const timeSinceLastActivity = currentTime - lastActivityTime;

      if (timeSinceLastActivity > this.inactivityLimit) {
        this.clearSession();
        return false;
      }

      const data = jwtDecode(token);
      const expirationTime = dayjs(data?.exp * 1000);
      return dayjs().isBefore(expirationTime);
    } catch (err) {
      return false;
    }
  }
}

export default AuthService;
