// API response থেকে ব্যবহার উপযোগী attendance error message বেছে নেয়।
export const errorText = (cause) => {
  const serverMessage =
    Object.values(cause?.response?.data?.errors || {})
      .flat()
      .find(Boolean) || cause?.response?.data?.message;
  if (serverMessage) return serverMessage;

  // No HTTP response at all (network/CORS/host down/aborted): the raw browser
  // text ("Failed to fetch") names neither the service nor the likely cause.
  if (cause instanceof TypeError && /fetch/i.test(cause.message || "")) {
    return "Cannot reach the attendance service. Check that it is running and that this site's origin is allowed (CORS).";
  }

  return cause?.message || "Unable to load attendance.";
};
