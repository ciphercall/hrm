import { useCallback, useEffect, useRef, useState } from "react";
import AttendanceDeviceIntegrationService from "@/services/integration/AttendanceDeviceIntegrationService";
import SectorService, { sectorLabel } from "@/services/SectorService";
import { isRateLimitError, rateLimitCooldownMs } from "@/utils/rateLimit";
import { apiError } from "../attendanceRequestFields";
import { defaults, filterDevices } from "../deviceFields";
import useAttendanceDeviceActions from "./useAttendanceDeviceActions";

const service = new AttendanceDeviceIntegrationService();

// Device registry list, choices, auto refresh এবং filter state একত্রে পরিচালনা করে।
export default function useAttendanceDevices() {
  const [rows, setRows] = useState([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  const [sectors, setSectors] = useState([]),
    [choiceError, setChoiceError] = useState("");
  const [choiceRetry, setChoiceRetry] = useState(0),
    [draft, setDraft] = useState(defaults),
    [query, setQuery] = useState(defaults);
  const [print, setPrint] = useState(false),
    controller = useRef(null),
    mounted = useRef(false),
    pausedUntil = useRef(0),
    actionRunning = useRef(false);
  // User action, visible-tab state ও rate limit অনুযায়ী registry list fetch করে।
  const load = useCallback(async ({ automatic = false } = {}) => {
    if (
      automatic &&
      (controller.current ||
        actionRunning.current ||
        Date.now() < pausedUntil.current ||
        document.visibilityState === "hidden")
    )
      return;
    controller.current?.abort();
    const request = new AbortController();
    controller.current = request;
    setLoading(true);
    setError("");
    try {
      const response = await service.list(
        { limit: 100 },
        { signal: request.signal }
      );
      if (!request.signal.aborted) {
        const data = Array.isArray(response) ? response : response?.data;
        if (!Array.isArray(data))
          throw Error("Invalid device registry response.");
        setRows(data);
        return true;
      }
    } catch (cause) {
      if (!request.signal.aborted) {
        if (isRateLimitError(cause))
          pausedUntil.current = Date.now() + rateLimitCooldownMs(cause);
        setError(
          apiError(cause, "Unable to load attendance devices.") +
            " Displayed records have been kept."
        );
      }
    } finally {
      if (controller.current === request) {
        controller.current = null;
        if (mounted.current) setLoading(false);
      }
    }
    return false;
  }, []);
  // Page visible/focused অবস্থায় refresh schedule করে listener cleanup করে।
  useEffect(() => {
    mounted.current = true;
    void load();
    const refresh = () => void load({ automatic: true });
    const interval = window.setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      mounted.current = false;
      controller.current?.abort();
      window.clearInterval(interval);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [load]);
  // Sector options approval dialog-এ ব্যবহার করতে load করে retry দেয়।
  useEffect(() => {
    let active = true;
    setChoiceError("");
    new SectorService()
      .getSecList()
      .then((data) => {
        if (active)
          setSectors(
            (data || []).map((row) => ({
              value: String(row.id),
              label: sectorLabel(row),
              code: row.sectorCode,
            }))
          );
      })
      .catch(() => {
        if (active) setChoiceError("Unable to load sectors.");
      });
    return () => {
      active = false;
    };
  }, [choiceRetry]);
  const actions = useAttendanceDeviceActions({
    rows,
    sectors,
    load,
    actionRunning,
  });
  return {
    rows,
    loading,
    error,
    setError,
    sectors,
    choiceError,
    choiceRetry,
    setChoiceRetry,
    draft,
    setDraft,
    query,
    setQuery,
    print,
    setPrint,
    ...actions,
    load,
    filtered: filterDevices(rows, query),
  };
}
