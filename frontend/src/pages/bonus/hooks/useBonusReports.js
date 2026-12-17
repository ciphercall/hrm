import { useEffect, useState } from "react";
import EmployeeService from "@/services/EmployeeService";
import SectorService from "@/services/SectorService";
import BonusService from "@/services/BonusService";
import { defaults, groupKey, statuses } from "../bonusReportFields";

// Bonus report rows, filter lookups, selection, and request retry state পরিচালনা করে।
export default function useBonusReports({
  summary,
  initialPrint,
  initialFilters,
  group,
}) {
  const [draft, setDraft] = useState(() => ({
      ...defaults(),
      ...initialFilters,
      group,
    })),
    [query, setQuery] = useState(() => ({
      ...defaults(),
      ...initialFilters,
      group,
    }));
  const [rows, setRows] = useState([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  const [employees, setEmployees] = useState([]),
    [sectors, setSectors] = useState([]),
    [choiceError, setChoiceError] = useState(""),
    [choiceRetry, setChoiceRetry] = useState(0);
  const [print, setPrint] = useState(initialPrint),
    [selected, setSelected] = useState(null),
    [applied, setApplied] = useState(null);
  const refresh = () => setRetry((n) => n + 1);
  // Summary/group/employee report mode অনুযায়ী সঠিক API endpoint চালায়।
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    const service = new BonusService();
    (group
      ? service.getBonusSumView(group.date, group.sector)
      : summary
        ? service.getBonusSummaryGrouped()
        : service.getAll(
            query.employee,
            query.sector,
            query.category,
            query.type,
            statuses.find((option) => option.value === query.status)?.label ||
              "",
            query.from,
            query.to
          )
    )
      .then((data) => {
        if (!Array.isArray(data)) throw Error("Invalid bonus response");
        if (active) {
          setRows(
            summary ? data.map((row) => ({ ...row, id: groupKey(row) })) : data
          );
          setApplied(query);
          setSelected((current) =>
            current ? data.find((row) => row.id === current.id) || null : null
          );
        }
      })
      .catch((cause) => {
        if (active)
          setError(
            cause?.response?.data?.message ||
              "Unable to load bonuses. Existing records have been kept."
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [summary, query, retry, group?.date, group?.sector]);
  // Employee ও sector filters আলাদাভাবে load করে retry choices-এ পুনরায় আনে।
  useEffect(() => {
    let active = true;
    Promise.allSettled([
      summary ? Promise.resolve([]) : new EmployeeService().getEmpList(),
      new SectorService().options(),
    ]).then((results) => {
      if (!active) return;
      const errors = [];
      if (results[0].status === "fulfilled")
        setEmployees(
          results[0].value.map((row) => ({
            value: String(row.id),
            label: [row.emp_id, row.first_name, row.last_name]
              .filter(Boolean)
              .join(" "),
          }))
        );
      else errors.push("employees");
      if (results[1].status === "fulfilled")
        setSectors(
          results[1].value.map((row) => ({
            value: String(row.value ?? row.id),
            label: row.label || row.name,
          }))
        );
      else errors.push("sectors");
      setChoiceError(
        errors.length ? "Unable to load " + errors.join(", ") + "." : ""
      );
    });
    return () => {
      active = false;
    };
  }, [summary, choiceRetry]);
  return {
    draft,
    setDraft,
    query,
    setQuery,
    rows,
    loading,
    error,
    setError,
    refresh,
    employees,
    sectors,
    choiceError,
    retryChoices: () => setChoiceRetry((n) => n + 1),
    print,
    setPrint,
    selected,
    setSelected,
    applied,
  };
}
