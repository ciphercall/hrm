import React, { lazy, Suspense, useEffect, useMemo, useState } from "react";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import DesignationService from "@/services/DesignationService";
import DepartmentService from "@/services/DepartmentService";
import "../employees/css/Employees.css";
import "./Designation.css";
import DesignationPageHeader from "./components/DesignationPageHeader";
import DesignationSearchPanel from "./components/DesignationSearchPanel";
import DesignationOverviewTable from "./components/DesignationOverviewTable";
import {
  emptyFilters,
  designationName,
  pdfColumns,
  detailFields,
} from "./designationConfig";

const Viewer = lazy(() => import("@/components/ui/TablePdfViewer"));
/** Owns designation loading, option loading, applied filters, and view selection. */
export default function DesignationIndex() {
  const [rows, setRows] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [optionsError, setOptionsError] = useState("");
  const [retry, setRetry] = useState(0);
  const [draft, setDraft] = useState(emptyFilters);
  const [query, setQuery] = useState(emptyFilters);
  const [print, setPrint] = useState(false);

  // Apply the page filters only after the user submits the search form.
  const search = () => {
    setQuery({ ...draft });
    setPrint(false);
  };

  // Reset both draft and active filters so the results return to the full list.
  const resetFilters = () => {
    const cleanFilters = emptyFilters();
    setDraft(cleanFilters);
    setQuery(cleanFilters);
    setPrint(false);
  };

  // Load the filtered records and ignore responses from requests that are no longer current.
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    new DesignationService()
      .getAll(query.name, query.departmentId, query.facilityType)
      .then((data) => {
        if (active) setRows(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (active) setError("Unable to load designations. Please retry.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [query.name, query.departmentId, query.facilityType, retry]);

  // Load department labels independently so their failure does not hide designations.
  useEffect(() => {
    let active = true;
    setOptionsError("");

    new DepartmentService()
      .getAll()
      .then((data) => {
        if (active) {
          setDepartments(
            (Array.isArray(data) ? data : []).map((department) => ({
              value: String(department.id),
              label: department.name || `Department ${department.id}`,
            }))
          );
        }
      })
      .catch(() => {
        if (active) setOptionsError("Department options could not be loaded.");
      });

    return () => {
      active = false;
    };
  }, [retry]);

  // Status is filtered in memory after the service returns the other query results.
  const filteredRows = useMemo(
    () =>
      rows.filter(
        (row) =>
          !query.status ||
          String(row.status || "").toLowerCase() === query.status
      ),
    [rows, query.status]
  );
  const refresh = () => setRetry((value) => value + 1);

  return (
    <div className="employee-list-page designation-page">
      <DesignationPageHeader />
      <DesignationSearchPanel
        draft={draft}
        setDraft={setDraft}
        departments={departments}
        loading={loading}
        rows={filteredRows}
        onSearch={search}
        onReset={resetFilters}
        onRefresh={refresh}
        print={print}
        setPrint={setPrint}
      />
      {optionsError && (
        <div role="status" className="designation-option-notice">
          {optionsError}
        </div>
      )}
      {error && (
        <div role="alert" className="employee-error">
          {error}
          <button type="button" onClick={refresh}>
            Retry
          </button>
        </div>
      )}
      {print ? (
        <Renderer permissions={[permissions.designation.print]}>
          <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
            <Viewer
              title="Designations"
              filename="designations.pdf"
              data={filteredRows}
              columns={pdfColumns}
              detailFields={detailFields}
              getRowLabel={designationName}
            />
          </Suspense>
        </Renderer>
      ) : (
        <DesignationOverviewTable
          rows={filteredRows}
          loading={loading}
          onRefresh={refresh}
          query={query}
        />
      )}
    </div>
  );
}
