import { useEffect, useMemo, useState } from "react";
import PayrollService from "@/services/PayrollService";
import SectorService, { sectorLabel } from "@/services/SectorService";
import { bankPayrollDefaults } from "../bankPayrollFields";

// Bank payroll list-এর multiselect choices, query results এবং totals পরিচালনা করে।
export default function useBankPayrollData(initialFilters) {
  const [filters, setFilters] = useState(
    () => initialFilters || bankPayrollDefaults()
  );
  const [query, setQuery] = useState(
    () => initialFilters || bankPayrollDefaults()
  );
  const [rows, setRows] = useState([]),
    [sectors, setSectors] = useState([]);
  const [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  const [choiceError, setChoiceError] = useState(""),
    [choiceRetry, setChoiceRetry] = useState(0),
    [retry, setRetry] = useState(0);
  // Sector names/ids normalize করে searchable multi-select-এর option বানায়।
  useEffect(() => {
    let active = true;
    new SectorService()
      .getSecList()
      .then((data) => {
        if (!active) return;
        setSectors(
          (data || []).map((row) => ({
            value: String(row.value ?? row.id),
            label: sectorLabel(
              row.label ? { name: row.label, sectorCode: row.sectorCode } : row
            ),
            code: row.sectorCode,
          }))
        );
        setChoiceError("");
      })
      .catch(() => {
        if (active) setChoiceError("Unable to load sectors.");
      });
    return () => {
      active = false;
    };
  }, [choiceRetry]);
  // Month/year pair মিলিয়ে bank payroll API-তে criteria পাঠায়।
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    const month =
      query.month && query.year
        ? query.year + "-" + Number(query.month)
        : "";
    new PayrollService()
      .getBankListPayrolls(query.sectors, month, query.paymentMethod, {
        signal: controller.signal,
      })
      .then((data) => {
        if (!controller.signal.aborted)
          setRows((data || []).map((row, index) => ({ ...row, id: index })));
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError(
            "Unable to load bank payroll summaries. Displayed records have been kept."
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [query, retry]);
  const total = useMemo(
    () =>
      rows.reduce(
        (result, row) => ({
          basics: result.basics + (Number(row.basics) || 0),
          gross: result.gross + (Number(row.sGross) || 0),
          receivable: result.receivable + (Number(row.netReceivable) || 0),
        }),
        { basics: 0, gross: 0, receivable: 0 }
      ),
    [rows]
  );
  return {
    filters,
    setFilters,
    query,
    setQuery,
    rows,
    sectors,
    loading,
    error,
    setError,
    choiceError,
    retry: () => setRetry((n) => n + 1),
    retryChoices: () => setChoiceRetry((n) => n + 1),
    total,
  };
}
