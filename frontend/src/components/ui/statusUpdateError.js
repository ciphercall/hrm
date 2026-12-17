export function isNotificationError(error) {
  const message = String(
    error?.response?.data?.message || error?.message || ""
  );
  return /(?:[?&](?:contacts|senderid|msg)=|\b(?:sms|notification)\b.*(?:failed|failure|error|could not)|(?:failed|failure|error|could not).*\b(?:sms|notification)\b)/i.test(
    message
  );
}
export function statusUpdateError(error) {
  const message = String(
    error?.response?.data?.message || error?.message || ""
  ).trim();
  if (isNotificationError(error))
    return "The server could not send the status notification. Refresh the record to check its status before trying again.";
  if (
    !message ||
    message.length > 350 ||
    /https?:\/\/|<[^>]+>|SQLSTATE|Stack trace|cURL error|\b(?:password|token|api_key)\s*[=:]/i.test(
      message
    )
  )
    return "Unable to update status. Please try again.";
  return message;
}
export const escapeValidationMessage = (message) =>
  message
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
