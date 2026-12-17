import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import Swal from "sweetalert2";
import { toast } from "react-toastify";
import PayrollService from "@/services/PayrollService";
import createAppAlert from "@/components/ui/createAppAlert";
import AuthorizationService from "@/services/AuthorizationService";
import permissions from "@/constant/permissions";
import { employeeName, money, monthLabel } from "../payrollFields";
import { recalculateBulk, cleanBulkRows } from "../payrollSummaryFields";

// Payroll group data, edit state, refresh guard आणि save flow পরিচালনা করে।
export default function usePayrollSummaryDetails({
  month,
  sectorId,
  initialRows,
  initialPrint,
}) {
  const { user } = useSelector((state) => state.auth),
    authorization = new AuthorizationService(user || null),
    canEdit = authorization.canRender(
      [permissions.payroll.update],
      user?.permissions || []
    );
  const navigate = useNavigate(),
    running = useRef(false);
  const seed = (data) =>
    (data || []).map((row, index) => ({ ...row, _draftId: index }));
  const [rows, setRows] = useState(() => seed(initialRows)),
    [original, setOriginal] = useState(() => seed(initialRows)),
    [loading, setLoading] = useState(!initialRows),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0),
    [saving, setSaving] = useState(false),
    [print, setPrint] = useState(initialPrint),
    [filter, setFilter] = useState(""),
    [query, setQuery] = useState("");
  const valid = /^\d{4}-(0[1-9]|1[0-2])$/.test(month || "") && !!sectorId;
  // Sector ও month বৈধ হলে API থেকে payroll rows আনে; request বাতিল হলে state ছোঁয় না।
  useEffect(() => {
    if (!valid) {
      setError(
        "Select a sector and month from Payroll Summaries to open this group."
      );
      setLoading(false);
      return;
    }
    if (initialRows && retry === 0) return;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    new PayrollService()
      .getPayrollsWith(month, sectorId, { signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        const next = seed(data);
        setRows(next);
        setOriginal(next);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError(
            "Unable to load payrolls. Displayed records have been kept."
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [month, sectorId, retry, valid, initialRows]);
  // Saved rows-এর সঙ্গে তুলনা করে unsaved change আছে কি না জানায়।
  const dirty = useMemo(
    () => JSON.stringify(rows) !== JSON.stringify(original),
    [rows, original]
  );
  // Refresh-এর আগে edit হারিয়ে যেতে পারে বলে user-এর সম্মতি নেয়।
  const refresh = useCallback(async () => {
    if (dirty) {
      const answer = await createAppAlert().fire({
        icon: "question",
        title: "Discard unsaved payroll changes?",
        text: "Refreshing replaces your edits with the saved payroll values.",
        showCancelButton: true,
        confirmButtonText: "Discard and refresh",
        cancelButtonText: "Keep editing",
        focusCancel: true,
      });
      if (!answer.isConfirmed) return;
    }
    setRetry((current) => current + 1);
  }, [dirty]);
  const sectorName = rows[0]?.sector?.name || `Sector #${sectorId}`,
    title = `${sectorName} · ${monthLabel(month)}`;
  // Edit permission থাকলে সংশ্লিষ্ট row update করে হিসাবগুলো আবার মেলায়।
  function changeRow(id, key, input) {
    if (!canEdit) return;
    setRows((current) =>
      current.map((row) =>
        row._draftId === id ? recalculateBulk(row, key, input) : row
      )
    );
  }
  // Search query অনুযায়ী employee name বা ID-তে মেলা rows দেখায়।
  const visible = useMemo(
    () =>
      rows.filter(
        (row) =>
          employeeName(row)
            .toLowerCase()
            .includes(query.trim().toLowerCase()) ||
          String(row.employee?.emp_id || "")
            .toLowerCase()
            .includes(query.trim().toLowerCase())
      ),
    [rows, query]
  );
  // পুরো group-এর নির্দিষ্ট payroll field-এর যোগফল হিসাব করে।
  const totals = (key) =>
    rows.reduce((sum, row) => sum + (Number(row[key]) || 0), 0);
  // Print ও review step-এ দেখানোর group summary তৈরি করে।
  const sections = [
    {
      title: "Payroll group",
      fields: [
        { label: "Sector", value: sectorName },
        { label: "Month", value: monthLabel(month) },
        { label: "Employees", value: rows.length },
        { label: "State", value: dirty ? "Unsaved updates" : "Saved payroll" },
      ],
    },
    {
      title: "Group totals",
      fields: [
        { label: "Gross salary", value: money(totals("sGross")) },
        { label: "Net salary", value: money(totals("netSalary")) },
        { label: "Net pay", value: money(totals("netPay")) },
        { label: "Net receivable", value: money(totals("netReceivable")) },
      ],
    },
  ];
  // প্রথম দুই ধাপে review এগোয়; শেষ ধাপে নিশ্চিত হয়ে bulk payroll update করে।
  async function submit(event) {
    event.preventDefault();
    if (running.current || loading || !valid || !canEdit) return;
    if (!dirty) {
      setError("Change a payroll value before updating.");
      return;
    }
    running.current = true;
    setSaving(true);
    setError("");
    try {
      const payrolls = cleanBulkRows(rows);
      const answer = await createAppAlert().fire({
        icon: "question",
        title: "Update payroll group?",
        text: `Update ${rows.length} employee payroll records for ${title}?`,
        showCancelButton: true,
        confirmButtonText: "Yes, update payrolls",
        cancelButtonText: "Cancel",
        focusCancel: true,
        showLoaderOnConfirm: true,
        allowOutsideClick: () => !Swal.isLoading(),
        allowEscapeKey: () => !Swal.isLoading(),
        preConfirm: async () => {
          try {
            await new PayrollService().updatePayrolls({ payrolls });
            return true;
          } catch (err) {
            Swal.showValidationMessage(
              err?.response?.data?.message ||
                "Unable to update payrolls. Please try again."
            );
            return false;
          }
        },
      });
      if (!answer.isConfirmed) return;
      toast.success("Payroll group updated successfully");
      setOriginal(rows);
      navigate("/payroll-summaries");
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          "Unable to update the payroll group. Please retry."
      );
    } finally {
      running.current = false;
      setSaving(false);
    }
  }
  // Page ও child component-গুলোকে প্রয়োজনীয় state এবং action দেয়।
  return {
    canEdit,
    rows,
    loading,
    error,
    setRetry,
    print,
    setPrint,
    filter,
    setFilter,
    query,
    setQuery,
    valid,
    dirty,
    refresh,
    title,
    changeRow,
    visible,
    totals,
    sections,
    submit,
  };
}
