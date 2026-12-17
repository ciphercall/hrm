import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import createAppAlert from "@/components/ui/createAppAlert";
import BonusService from "@/services/BonusService";
import SectorService from "@/services/SectorService";
import {
  defaults,
  validateScope,
  calculate,
  total,
  money,
  bonusPayload,
} from "../bonusApplyFields";

// Bonus workflow-এর form, async requests, calculation ও save lifecycle পরিচালনা করে।
export default function useBonusApplication() {
  const navigate = useNavigate(),
    running = useRef(false),
    requestRef = useRef(null);
  const [form, setForm] = useState(defaults),
    [sectors, setSectors] = useState([]),
    [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false),
    [saving, setSaving] = useState(false),
    [error, setError] = useState(""),
    [choiceError, setChoiceError] = useState(""),
    [retry, setRetry] = useState(0),
    [calculated, setCalculated] = useState(false),
    [print, setPrint] = useState(false);
  // Sector options fetch করে এবং unmount হলে in-flight employee query বন্ধ করে।
  useEffect(() => {
    let active = true;
    new SectorService()
      .options()
      .then((data) => {
        if (active) {
          setSectors(
            (data || []).map((row) => ({
              value: String(row.value ?? row.id),
              label: row.label || row.name,
            }))
          );
          setChoiceError("");
        }
      })
      .catch(() => {
        if (active) setChoiceError("Unable to load sectors.");
      });
    return () => {
      active = false;
    };
  }, [retry]);
  useEffect(() => () => requestRef.current?.abort(), []);
  // Field value বদলালে stale calculation/print reset করে; scope বদলালে old request cancel করে।
  function change(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
    setError("");
    setPrint(false);
    setCalculated(false);
    if (
      ["sectorId", "durationType", "durationValue", "referenceDate"].includes(
        key
      )
    ) {
      requestRef.current?.abort();
      setLoading(false);
      setRows([]);
    }
  }
  // Selected eligibility scope দিয়ে employee rows load করে।
  async function load() {
    const message = validateScope(form);
    if (message) {
      setError(message);
      return;
    }
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    setLoading(true);
    setError("");
    try {
      const data = await new BonusService().populateEmployeesForBonus(
        {
          sectorId: Number(form.sectorId),
          durationType: form.durationType,
          durationValue: Number(form.durationValue),
          referenceDate: form.referenceDate,
        },
        { signal: controller.signal }
      );
      if (controller.signal.aborted) return;
      if (!Array.isArray(data)) throw Error("Invalid employee response.");
      setRows(
        data.map((row) => ({ ...row, id: row.employeeId, calculatedBonus: 0 }))
      );
      setCalculated(false);
      if (!data.length)
        setError("No eligible employees match the selected criteria.");
    } catch (cause) {
      if (!controller.signal.aborted)
        setError(
          cause?.response?.data?.message ||
            cause.message ||
            "Unable to load employees."
        );
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }
  // Current inputs অনুযায়ী সব employee bonus পুনরায় গণনা করে।
  function recalculate() {
    if (!rows.length) {
      setError("Load eligible employees before calculating the bonus.");
      return;
    }
    try {
      setRows(calculate(rows, form));
      setCalculated(true);
      setError("");
    } catch (cause) {
      setError(cause.message);
    }
  }
  // Confirm dialog দিয়ে bonus save করে summary page-এ যায়।
  async function apply() {
    if (running.current) return;
    if (!calculated) {
      setError("Calculate bonus before applying it.");
      return;
    }
    let payload;
    try {
      payload = bonusPayload(form, rows);
    } catch (cause) {
      setError(cause.message);
      return;
    }
    running.current = true;
    setSaving(true);
    try {
      const alert = createAppAlert();
      const result = await alert.fire({
        icon: "question",
        title: "Confirm employee bonus",
        text:
          "Apply " +
          money(total(rows)) +
          " total bonus to " +
          rows.length +
          " employees for " +
          form.bonusName +
          "?",
        showCancelButton: true,
        confirmButtonText: "Yes, apply bonus",
        cancelButtonText: "Cancel",
        showLoaderOnConfirm: true,
        allowOutsideClick: () => !Swal.isLoading(),
        allowEscapeKey: () => !Swal.isLoading(),
        preConfirm: async () => {
          try {
            await new BonusService().storeOrUpdateBonus(payload);
            return true;
          } catch (cause) {
            Swal.showValidationMessage(
              cause?.message ||
                cause?.response?.data?.message ||
                "Unable to apply bonus. Please retry."
            );
            return false;
          }
        },
      });
      if (result.isConfirmed) {
        toast.success("Bonus applied successfully");
        navigate("/bonus-summaries");
      }
    } finally {
      running.current = false;
      setSaving(false);
    }
  }
  return {
    form,
    setForm,
    sectors,
    rows,
    setRows,
    loading,
    saving,
    error,
    choiceError,
    retrySectors: () => setRetry((n) => n + 1),
    calculated,
    print,
    setPrint,
    change,
    load,
    recalculate,
    apply,
  };
}
