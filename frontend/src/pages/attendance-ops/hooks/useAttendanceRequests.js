import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import AttendanceRequestIntegrationService from "@/services/integration/AttendanceRequestIntegrationService";
import SectorService, { sectorLabel } from "@/services/SectorService";
import confirmApprovalDecision from "@/components/ui/confirmApprovalDecision";
import { isRateLimitError, rateLimitCooldownMs } from "@/utils/rateLimit";
import {
  defaults,
  buildApiParams,
  employeeLabel,
  allowedDecisions,
  apiError,
} from "../attendanceRequestFields";

const service = new AttendanceRequestIntegrationService();

// request list-এর API, filter, decision ও detail state এক জায়গায় রাখে।
export default function useAttendanceRequests() {
  const [draft, setDraft] = useState(defaults);
  const [query, setQuery] = useState(defaults);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sectors, setSectors] = useState([]);
  const [choiceError, setChoiceError] = useState("");
  const [choiceRetry, setChoiceRetry] = useState(0);
  const [print, setPrint] = useState(false);
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const controller = useRef(null);
  const pausedUntil = useRef(0);
  const decisionRunning = useRef(false);
  const mounted = useRef(false);
  const reduced = useReducedMotion();

  // filter অনুসারে request আনে এবং পুরনো request abort করে; rate limit-এ refresh বিরতি দেয়।
  const load = useCallback(async (filters, { automatic = false } = {}) => {
    if (
      automatic &&
      (controller.current ||
        decisionRunning.current ||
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
      const response = await service.getRequests(buildApiParams(filters), {
        signal: request.signal,
      });
      if (!request.signal.aborted) {
        const data = Array.isArray(response) ? response : response?.data;
        if (!Array.isArray(data))
          throw Error("Invalid attendance requests response.");
        setRows(data);
        setSelected((current) =>
          current ? data.find((row) => row.id === current.id) || null : null
        );
        return true;
      }
    } catch (cause) {
      if (!request.signal.aborted) {
        if (isRateLimitError(cause))
          pausedUntil.current = Date.now() + rateLimitCooldownMs(cause);
        setError(
          apiError(cause, "Unable to load attendance requests.") +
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

  // component বন্ধ হলে চলতি network request বাতিল করে।
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      controller.current?.abort();
    };
  }, []);

  // active filter বদলালে list আনে এবং ৩০ সেকেন্ড পরপর background refresh করে।
  useEffect(() => {
    void load(query);
    const refresh = () => void load(query, { automatic: true });
    const interval = window.setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
      controller.current?.abort();
    };
  }, [query, load]);

  // sector filter-এর option আনে এবং ব্যর্থ হলে retry state দিয়ে আবার চেষ্টা করে।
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

  // role ও allowed decision যাচাই করে confirmation সহ supervisor/HR action করে।
  const decide = async (row, action) => {
    if (
      decisionRunning.current ||
      !allowedDecisions(row).some(
        (item) => item.role === action.role && item.decision === action.decision
      )
    )
      return;
    decisionRunning.current = true;
    setBusy(true);
    try {
      await confirmApprovalDecision({
        title: action.label,
        recordLabel: employeeLabel(row),
        onUpdate: (remarks) =>
          action.role === "supervisor"
            ? service.supervisorDecision(row.id, {
                decision: action.decision,
                remarks,
              })
            : service.hrDecision(row.id, {
                decision: action.decision,
                remarks,
              }),
        onSuccess: async () => {
          if (!(await load(query))) throw Error("Refresh failed");
        },
      });
    } finally {
      decisionRunning.current = false;
      if (mounted.current) setBusy(false);
    }
  };

  // request detail নির্বাচন করে পেজের শুরুতে নিয়ে যায়।
  const view = (row) => {
    setSelected(row);
    window.scrollTo({ top: 0, behavior: reduced ? "instant" : "smooth" });
  };

  return {
    draft,
    setDraft,
    query,
    setQuery,
    rows,
    loading,
    error,
    setError,
    sectors,
    choiceError,
    choiceRetry,
    setChoiceRetry,
    print,
    setPrint,
    selected,
    setSelected,
    busy,
    reduced,
    load,
    decide,
    view,
  };
}
