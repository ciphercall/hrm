import { describeError } from "@/lib/errorEnvelope";

/**
 * One classifier for sign-in failures.
 *
 * Before this, 400/401/403/422 were ALL reported as "email or password is
 * incorrect" — so a disabled, banned, or mobile-access-off account was told its
 * password was wrong, and a short password was blamed on the login.
 */
export function getLoginErrorMessage(error) {
  if (error?.isRateLimited || error?.response?.status === 429) {
    return "Too many sign-in attempts. Please wait a moment and try again.";
  }

  const described = describeError(error, { action: "sign in" });
  const data = error?.response?.data ?? {};
  const firstFieldError = described.fieldErrors
    ? Object.values(described.fieldErrors).flat().find(Boolean)
    : null;

  switch (described.kind) {
    case "offline":
      return "You are offline. Reconnect and try signing in again.";
    case "timeout":
      return "The sign-in request timed out. The server may be busy — try again shortly.";
    case "unreachable":
      return "Cannot reach the sign-in service. It may be down, or this domain is not allowed by the server's CORS settings. Please contact IT if this persists.";
    case "validation":
      return firstFieldError || "Please check the details you entered and try again.";
    case "auth":
      return "The email / username or password is incorrect. Please check your details and try again.";
    case "forbidden":
      // Inactive / banned / mobile-access-disabled: the backend sentence is the
      // only one that tells the user what to actually do.
      return data.message || "This account is not allowed to sign in. Please contact your administrator.";
    case "rate_limited":
      return "Too many sign-in attempts. Please wait a moment and try again.";
    case "server":
      return described.requestId
        ? `Sign-in is temporarily unavailable. Reference: ${String(described.requestId).slice(0, 8)}.`
        : "Sign-in is temporarily unavailable. Please try again shortly.";
    default:
      return "Sign-in is temporarily unavailable. Please try again shortly.";
  }
}
