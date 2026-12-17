import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import AttendanceWorkflowService from "@/services/AttendanceWorkflowService";
import SectorService, { sectorLabel } from "@/services/SectorService";
import { defaults, filterAssignments } from "../supervisorFields";
import { apiError } from "../attendanceRequestFields";

const service = new AttendanceWorkflowService();

// assignment page-এর list, filter, sector options এবং dialog state সামলায়।
export default function useSupervisorAssignments() {
  const [draft, setDraft] = useState(defaults);
  const [query, setQuery] = useState(defaults);
  const [rows, setRows] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [choiceError, setChoiceError] = useState("");
  const [choiceRetry, setChoiceRetry] = useState(0);
  const [print, setPrint] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const [deactivating, setDeactivating] = useState(null);
  const controller = useRef(null);
  const mounted = useRef(false);
  const reduced = useReducedMotion();

  // নির্বাচিত sector-এর assignments আনে এবং আগের request বাতিল করে।
  const load = useCallback(async (sector) => {
    controller.current?.abort();
    const request = new AbortController();
    controller.current = request;
    setLoading(true);
    setError("");
    try {
      const response = await service.getSupervisorAssignments(
        { limit: 100, sectorId: sector || undefined },
        { signal: request.signal }
      );
      if (!request.signal.aborted) {
        const data = Array.isArray(response) ? response : response?.data;
        if (!Array.isArray(data)) throw Error("Invalid assignment response.");
        setRows(data);
        setSelected((current) =>
          current ? data.find((row) => row.id === current.id) || null : null
        );
        return true;
      }
    } catch (cause) {
      if (!request.signal.aborted)
        setError(
          apiError(cause, "Unable to load assignments.") +
            " Displayed records have been kept."
        );
    } finally {
      if (controller.current === request) {
        controller.current = null;
        if (mounted.current) setLoading(false);
      }
    }
    return false;
  }, []);

  // unmount-এ চলতি list request বাতিল করে state update আটকায়।
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      controller.current?.abort();
    };
  }, []);

  // sector filter বদলালে matching assignment list নতুন করে আনে।
  useEffect(() => {
    void load(query.sectorId);
    return () => controller.current?.abort();
  }, [query.sectorId, load]);

  // sector dropdown-এর data আনে এবং retry button-এর জন্য error রাখে।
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

  // row detail দেখানোর সময় list state রেখে স্ক্রল করে উপরে দেখায়।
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
    sectors,
    loading,
    error,
    setError,
    choiceError,
    choiceRetry,
    setChoiceRetry,
    print,
    setPrint,
    formOpen,
    setFormOpen,
    selected,
    setSelected,
    deactivating,
    setDeactivating,
    reduced,
    load,
    view,
    filtered: filterAssignments(rows, query),
    service,
  };
}
