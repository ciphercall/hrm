const PASSWORD_ALPHABET =
  "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const randomIndex = (max) => {
  const cryptoApi = globalThis?.crypto;

  if (cryptoApi?.getRandomValues) {
    const buffer = new Uint32Array(1);
    cryptoApi.getRandomValues(buffer);
    return buffer[0] % max;
  }

  return Math.floor(Math.random() * max);
};

export function generatePassword(length = 12) {
  const size = Math.max(8, Math.min(Number(length) || 12, 50));
  let password = "";

  for (let index = 0; index < size; index += 1) {
    password += PASSWORD_ALPHABET[randomIndex(PASSWORD_ALPHABET.length)];
  }

  return password;
}

export function validateOnboard(form = {}) {
  const errors = {};
  const name = String(form.name || "").trim();
  const email = String(form.email || "").trim();
  const password = String(form.password || "");

  if (!name) errors.name = "Full name is required.";
  if (!email) errors.email = "Email address is required.";
  else if (!EMAIL_PATTERN.test(email))
    errors.email = "Enter a valid email address.";

  if (!password) errors.password = "Password is required.";
  else if (password.length < 8)
    errors.password = "Password must be at least 8 characters.";
  else if (password.length > 50)
    errors.password = "Password must be 50 characters or fewer.";

  if (!form.employeeId)
    errors.employeeId = "Select the employee this account belongs to.";

  return errors;
}

export function buildOnboardPayload(form = {}) {
  return {
    name: String(form.name || "").trim(),
    username: String(form.username || "").trim(),
    email: String(form.email || "").trim(),
    password: String(form.password || ""),
    employeeId: String(form.employeeId || ""),
    mobileAppAccess: Boolean(form.mobileAppAccess),
  };
}

export function employeeOptions(list = [], linkedIds = []) {
  const linked = new Set((linkedIds || []).map((id) => String(id)));

  return (list || [])
    .map((employee) => ({
      value: String(employee?.id ?? ""),
      label:
        `${employee?.first_name || ""} ${employee?.last_name || ""} (${employee?.emp_id || employee?.id})`.trim(),
    }))
    .filter((option) => option.value && !linked.has(option.value));
}

export function credentialDownloadPairs(payload) {
  const downloads = payload?.downloads || {};

  return ["arm64", "armv7"]
    .map((key) => {
      const entry = downloads[key];

      if (!entry?.url) return null;

      return {
        key,
        label: entry.label || key,
        url: entry.url,
        file: entry.file || "",
      };
    })
    .filter(Boolean);
}
