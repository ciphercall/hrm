import { useEffect, useRef, useState } from "react";
import Swal from "sweetalert2";
import { toast } from "react-toastify";
import createAppAlert from "@/components/ui/createAppAlert";
import MealService from "@/services/MealService";
import SectorService, { sectorLabel } from "@/services/SectorService";
import EmployeeFacilityService from "@/services/EmployeeFacilityService";
import {
  defaults,
  validate,
  normalize,
  changes,
  validateRows,
  payload,
} from "../individualMealFields";

// Filter option, loaded meal এবং update-সংক্রান্ত state ও API action সামলাই।
export default function useIndividualMealUpdate() {
  const [draft, setDraft] = useState(defaults),
    [query, setQuery] = useState(null),
    [rows, setRows] = useState([]),
    [sectors, setSectors] = useState([]),
    [employees, setEmployees] = useState([]),
    [loading, setLoading] = useState(false),
    [saving, setSaving] = useState(false),
    [error, setError] = useState(""),
    [optionError, setOptionError] = useState(""),
    [ready, setReady] = useState(false),
    [retry, setRetry] = useState(0);
  const running = useRef(false);

  // Sector ও employee dropdown-এর option এক request-এ এনে component বন্ধ হলে update থামাই।
  useEffect(() => {
    let active = true;
    Promise.all([
      new SectorService().getSecList(),
      new EmployeeFacilityService().getLeaveEmpList(),
    ])
      .then(([sectorRows, employeeRows]) => {
        if (active) {
          setSectors(
            (sectorRows || []).map((row) => ({
              label: sectorLabel(row),
              value: row.id,
            }))
          );
          setEmployees(
            (employeeRows || []).map((row) => ({
              label: `${row.empId} · ${row.employeeName}`,
              value: row.employeeId,
            }))
          );
          setOptionError("");
        }
      })
      .catch(() => {
        if (active)
          setOptionError("Unable to load filter choices. Please retry.");
      });
    return () => {
      active = false;
    };
  }, [retry]);

  // Filter অনুসারে meal records load করি এবং অসম্পূর্ণ request বাতিল করি।
  useEffect(() => {
    if (!query) return undefined;
    const controller = new AbortController();
    setLoading(true);
    setReady(false);
    setError("");
    new MealService()
      .trackBeforeUpdate(
        query.startDate,
        query.endDate,
        query.sectorId,
        query.employeeId,
        { signal: controller.signal }
      )
      .then((data) => {
        if (!controller.signal.aborted) {
          setRows(normalize(data));
          setReady(true);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError("Unable to load meals. Reload before editing or saving.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [query, retry]);

  // Search-এর আগে validation করি এবং unsaved edit থাকলে replace করার অনুমতি চাই।
  async function search() {
    if (running.current) return;
    const message = validate(draft);
    if (message) {
      setError(message);
      return;
    }
    if (changes(rows).length) {
      const result = await createAppAlert().fire({
        icon: "question",
        title: "Discard unsaved changes?",
        text: "Loading meal records will replace your edits.",
        showCancelButton: true,
        confirmButtonText: "Discard and load",
        focusCancel: true,
      });
      if (!result.isConfirmed) return;
    }
    setQuery({ ...draft });
  }

  // পরিবর্তিত quantity যাচাই করে confirmation-এর পরে শুধু বদলানো meal save করি।
  async function save() {
    if (running.current || !ready || !query || loading) return;
    const message = validateRows(rows);
    if (message) {
      setError(message);
      return;
    }
    const changed = changes(rows);
    if (!changed.length) {
      setError("Change at least one meal quantity before saving.");
      return;
    }
    const captured = payload(query.employeeId, rows);
    const employee =
      employees.find((item) => String(item.value) === String(query.employeeId))
        ?.label || "this employee";
    running.current = true;
    setSaving(true);
    try {
      const result = await createAppAlert().fire({
        icon: "question",
        title: "Confirm meal update",
        text: `Update ${changed.length} meal record(s) for ${employee}?`,
        showCancelButton: true,
        confirmButtonText: "Yes, update",
        showLoaderOnConfirm: true,
        allowOutsideClick: () => !Swal.isLoading(),
        allowEscapeKey: () => !Swal.isLoading(),
        preConfirm: async () => {
          try {
            await new MealService().updateIndividual(captured);
            return true;
          } catch {
            Swal.showValidationMessage(
              "Unable to update meals. Please try again."
            );
            return false;
          }
        },
      });
      if (result.isConfirmed) {
        setRows((old) =>
          old.map((row) => ({
            ...row,
            breakfast: Number(row.newBreakfast),
            lunch: Number(row.newLunch),
            dinner: Number(row.newDinner),
          }))
        );
        setError("");
        toast.success("Meals updated successfully.");
      }
    } finally {
      running.current = false;
      setSaving(false);
    }
  }

  // Table-এর input থেকে meal quantity update করি, অন্য row অপরিবর্তিত রাখি।
  function updateQuantity(rowId, key, value) {
    if (running.current) return;
    setRows((old) =>
      old.map((row) =>
        row.id === rowId
          ? { ...row, ["new" + key[0].toUpperCase() + key.slice(1)]: value }
          : row
      )
    );
  }
  // Filter default-এ ফেরাই; বর্তমানে load করা report ইচ্ছাকৃতভাবে অক্ষত রাখি।
  function reset() {
    if (!running.current) setDraft(defaults());
  }
  return {
    draft,
    setDraft,
    query,
    setQuery,
    rows,
    setRows,
    sectors,
    employees,
    loading,
    saving,
    error,
    setError,
    optionError,
    ready,
    retry,
    setRetry,
    running,
    search,
    save,
    updateQuantity,
    reset,
  };
}
