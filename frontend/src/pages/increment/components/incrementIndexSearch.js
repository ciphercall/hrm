// Date range valid হলে query চালু করে, invalid হলে search থামিয়ে error দেখায়।
export default function createIncrementSearch(filters, setError, setQuery) {
  return function search() {
    if (filters.start && filters.end && filters.start > filters.end) {
      setError("From date must be before or equal to date.");
      return;
    }
    setError("");
    setQuery({ ...filters });
  };
}
