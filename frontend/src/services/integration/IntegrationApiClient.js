import { attendanceApiBase } from "./attendanceApiBase";

function buildUrl(path) {
  const normalized = path.replace(/^\//, "");
  if (normalized.startsWith("api/")) {
    return `${attendanceApiBase}/${normalized}`;
  }

  return `${attendanceApiBase}/api/${normalized}`;
}

export function integrationAuthHeaders() {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function appendSearchParam(url, key, value) {
  if (value === undefined || value === null || value === "") {
    return;
  }

  if (Array.isArray(value)) {
    const arrayKey = key.endsWith("[]") ? key : `${key}[]`;
    value.forEach((item) => {
      if (item !== undefined && item !== null && item !== "") {
        url.searchParams.append(arrayKey, String(item));
      }
    });
    return;
  }

  url.searchParams.set(key, String(value));
}

function extractErrorMessage(data, status) {
  const validationMessage =
    typeof data === "object" && data?.errors
      ? Object.values(data.errors).flat().find(Boolean)
      : null;

  if (typeof data === "string") {
    return data;
  }

  return validationMessage || data?.message || `Request failed (${status})`;
}

export async function integrationFetch(path, options = {}) {
  const endpoint = buildUrl(path);
  let response;
  try {
    response = await fetch(endpoint, {
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
      ...options,
    });
  } catch (error) {
    if (error instanceof TypeError && /fetch/i.test(error.message)) {
      throw unreachableError(error);
    }
    throw error;
  }

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const error = new Error(extractErrorMessage(data, response.status));
    error.response = { data, status: response.status };
    throw error;
  }

  return data;
}

function unreachableError(cause) {
  const error = new Error(
    `Cannot reach the attendance service at ${attendanceApiBase}. Check that it is running and that this site's origin is allowed (CORS).`
  );
  error.cause = cause;
  return error;
}

export async function integrationGet(path, params = {}, options = {}) {
  const url = new URL(buildUrl(path));
  Object.entries(params).forEach(([key, value]) => {
    appendSearchParam(url, key, value);
  });

  let response;
  try {
    response = await fetch(url.toString(), {
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
      ...options,
    });
  } catch (error) {
    // A rejected fetch (CORS preflight, DNS/TLS, host down, aborted slow
    // request) carries no HTTP response — surface reachability + target
    // instead of the browser's bare "Failed to fetch".
    if (error instanceof TypeError && /fetch/i.test(error.message)) {
      throw unreachableError(error);
    }
    throw error;
  }

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const error = new Error(extractErrorMessage(data, response.status));
    error.response = { data, status: response.status };
    throw error;
  }

  return data;
}

export async function integrationPost(path, body = {}, options = {}) {
  return integrationFetch(path, {
    method: "POST",
    body: JSON.stringify(body),
    ...options,
  });
}

export async function integrationPut(path, body = {}, options = {}) {
  return integrationFetch(path, {
    method: "PUT",
    body: JSON.stringify(body),
    ...options,
  });
}

export async function integrationDelete(path, options = {}) {
  return integrationFetch(path, {
    method: "DELETE",
    ...options,
  });
}

export async function zktecoIntegrationFetch(path, options = {}) {
  const normalized = path.replace(/^\//, "");
  try {
    return await integrationFetch(`zkteco/${normalized}`, options);
  } catch (error) {
    if (error instanceof TypeError && /fetch/i.test(error.message)) {
      const connectionError = new Error(
        `Cannot connect to the ZKTeco service at ${attendanceApiBase}. Check that the attendance integration service is running and reachable.`
      );
      connectionError.cause = error;
      throw connectionError;
    }

    throw error;
  }
}

export { attendanceApiBase };
