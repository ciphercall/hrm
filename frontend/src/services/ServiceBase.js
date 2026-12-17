import axios from 'axios';
import { jwtDecode } from 'jwt-decode';
import dayjs from 'dayjs';
import { toast } from 'react-toastify';

// Single-origin deployment: the SPA and the API share a hostname, so the
// default is the public HRM host. Local dev overrides it with
// VITE_BACKEND_URL in frontend/.env (e.g. http://127.0.0.1:8003).
const remote = 'https://hrm.ciphercall.dev';
const normalizeBaseUrl = (value) => value.replace(/\/$/, '');


const configuredBaseUrl = import.meta.env.VITE_BACKEND_URL?.trim();

// Production is the fallback for a deployed build only. In dev an unset
// VITE_BACKEND_URL used to point silently at production, so every local page
// looked like it was "writing to the wrong database"; make that visible.
if (!configuredBaseUrl) {
  if (import.meta.env.DEV) {
    console.warn(
      "VITE_BACKEND_URL is not set; API calls are going to the production backend."
    );
  }
}

const defaultBaseUrl = remote;
export const backendBaseURL = normalizeBaseUrl(configuredBaseUrl || defaultBaseUrl);
/** Shared axios instance for the HRM API calls. */
export const erpAxios = axios.create({
  baseURL: backendBaseURL,
});

let refreshPromise = null;
let rateLimitToastAt = 0;
let interceptorsInstalled = false;

export function applyAuthHeader(token) {
  if (token) {
    erpAxios.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete erpAxios.defaults.headers.common.Authorization;
  }
}

export function clearAuthStorage() {
  localStorage.removeItem('token');
  localStorage.removeItem('loginTime');
  localStorage.removeItem('lastActivityTime');
  localStorage.removeItem('user');
  applyAuthHeader(null);
}

export function seedActivityTime() {
  localStorage.setItem('lastActivityTime', String(Date.now()));
}

async function refreshAccessToken() {
  const token = localStorage.getItem('token');
  if (!token) {
    return null;
  }

  if (!refreshPromise) {
    refreshPromise = erpAxios
      .post(
        '/api/v1/refresh',
        {},
        {
          headers: { Authorization: `Bearer ${token}` },
          skipAuthRefresh: true,
        }
      )
      .then((res) => {
        const newToken = res?.data?.token;
        if (!newToken) {
          throw new Error('No token in refresh response');
        }
        localStorage.setItem('token', newToken);
        applyAuthHeader(newToken);
        return newToken;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

export function tokenNeedsRefresh(withinMs = 5 * 60 * 1000) {
  try {
    const token = localStorage.getItem('token');
    if (!token) return false;
    const data = jwtDecode(token);
    const expMs = (data?.exp || 0) * 1000;
    return dayjs(expMs).diff(dayjs()) <= withinMs;
  } catch {
    return false;
  }
}

export async function ensureFreshToken() {
  if (!tokenNeedsRefresh()) {
    return localStorage.getItem('token');
  }
  try {
    return await refreshAccessToken();
  } catch {
    return null;
  }
}

function redirectToLogin() {
  clearAuthStorage();
  if (window.location.pathname !== '/' && window.location.pathname !== '/login') {
    window.location.assign('/');
  }
}

export function installErpAxiosInterceptors() {
  if (interceptorsInstalled) return;
  interceptorsInstalled = true;

  const existing = localStorage.getItem('token');
  if (existing) {
    applyAuthHeader(existing);
  }

  erpAxios.interceptors.response.use(
    (response) => response,
    async (error) => {
      const status = error?.response?.status;
      const original = error?.config;

      if (status === 429) {
        const now = Date.now();
        if (!original?.skipErrorToast && now - rateLimitToastAt > 8000) {
          rateLimitToastAt = now;
          const retryAfter = error?.response?.headers?.['retry-after'];
          toast.error(
            retryAfter
              ? `Too many requests. Retry in ${retryAfter}s.`
              : 'Too many requests. Please wait a moment and try again.'
          );
        }
        error.isRateLimited = true;
        return Promise.reject(error);
      }

      if (
        status === 401 &&
        original &&
        !original.skipAuthRefresh &&
        !original._retry
      ) {
        original._retry = true;
        try {
          const newToken = await refreshAccessToken();
          if (newToken) {
            original.headers = original.headers || {};
            original.headers.Authorization = `Bearer ${newToken}`;
            return erpAxios(original);
          }
        } catch {
          // fall through to logout
        }
        // Tell the user why they were sent to the login screen; this used to be
        // a silent teleport that also lost any unsaved form data.
        toast.error('Your session has expired. Please sign in again.', { toastId: 'session-expired' });
        redirectToLogin();
        return Promise.reject(error);
      }

      return Promise.reject(error);
    }
  );
}

installErpAxiosInterceptors();

class ServiceBase {
  constructor() {
    this.axios = erpAxios;
    this.baseURL = backendBaseURL;
    const token = localStorage.getItem('token');
    if (token) {
      applyAuthHeader(token);
    }
  }

  multipartConfig = {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  };
}

export default ServiceBase;
