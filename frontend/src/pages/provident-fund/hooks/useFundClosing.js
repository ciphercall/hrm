import { useEffect, useRef, useState } from "react";
import Swal from "sweetalert2";
import { toast } from "react-toastify";
import ProvidentFundService from "@/services/ProvidentFundService";
import createAppAlert from "@/components/ui/createAppAlert";
import {
  normalizeMonth,
  closingError,
  closingPayload,
  closingMonthCount,
} from "../fundClosingFields";

// Fund closing-এর range load, step validation এবং confirmation state পরিচালনা করে।
export default function useFundClosing() {
  const [form, setForm] = useState({
    fromMonth: "",
    toMonth: "",
    interestRate: "",
  });
  const [range, setRange] = useState(null);
  const [reading, setReading] = useState(true),
    [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(""),
    [readError, setReadError] = useState("");
  const [retry, setRetry] = useState(0),
    [saving, setSaving] = useState(false),
    [complete, setComplete] = useState(false);
  const initialized = useRef(false),
    running = useRef(false);
  // Server-এর allowed month range আনে; প্রথম load-এ সেটি default form value হয়।
  useEffect(() => {
    let active = true;
    setReading(true);
    setReadError("");
    new ProvidentFundService()
      .getClosingRange()
      .then((data) => {
        if (!active) return;
        const next = {
          start: normalizeMonth(data?.start),
          end: normalizeMonth(data?.end),
        };
        setRange(next);
        setLoaded(true);
        if (!initialized.current) {
          setForm((current) => ({
            ...current,
            fromMonth: next.start,
            toMonth: next.end,
          }));
          initialized.current = true;
        }
      })
      .catch(() => {
        if (active)
          setReadError("Unable to load the closing range. Please retry.");
      })
      .finally(() => {
        if (active) setReading(false);
      });
    return () => {
      active = false;
    };
  }, [retry]);
  // Field বদলালে stale error ও completed indicator সরায়।
  function change(key, input) {
    setForm((current) => ({ ...current, [key]: input }));
    setError("");
    setComplete(false);
  }
  // Month range ও interest যাচাই করে confirmation flow চালায়।
  async function submit(event) {
    event.preventDefault();
    if (running.current || !loaded || reading || complete) return;
    const validation = closingError(form);
    if (validation) {
      setError(validation);
      return;
    }
    running.current = true;
    setSaving(true);
    setError("");
    try {
      const alert = createAppAlert();
      const result = await alert.fire({
        icon: "warning",
        title: "Close provident fund cycle?",
        text: `Close ${form.fromMonth} through ${form.toMonth} at ${form.interestRate}% interest?`,
        showCancelButton: true,
        confirmButtonText: "Yes, close cycle",
        cancelButtonText: "Cancel",
        focusCancel: true,
        showLoaderOnConfirm: true,
        allowOutsideClick: () => !Swal.isLoading(),
        allowEscapeKey: () => !Swal.isLoading(),
        preConfirm: async () => {
          try {
            await new ProvidentFundService().closeProvidentFundCycle(
              closingPayload(form)
            );
            return true;
          } catch (err) {
            Swal.showValidationMessage(
              err?.response?.data?.message ||
                "Unable to close this cycle. Please try again."
            );
            return false;
          }
        },
      });
      if (!result.isConfirmed) return;
      setComplete(true);
      toast.success("Provident fund cycle closed successfully");
      await alert.fire({
        icon: "success",
        title: "Cycle closed successfully",
        text: `${form.fromMonth} through ${form.toMonth} has been closed.`,
        confirmButtonText: "Done",
      });
      setRetry((current) => current + 1);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          "Unable to close the cycle. Please retry."
      );
    } finally {
      running.current = false;
      setSaving(false);
    }
  }
  const review = [
    ["From month", form.fromMonth],
    ["To month", form.toMonth],
    ["Period", `${closingMonthCount(form.fromMonth, form.toMonth)} months`],
    ["Interest rate", `${form.interestRate}%`],
  ];
  return {
    form,
    range,
    reading,
    loaded,
    error,
    readError,
    retryRange: () => setRetry((current) => current + 1),
    saving,
    complete,
    change,
    submit,
    review,
  };
}
