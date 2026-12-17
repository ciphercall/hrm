import React, { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import GlobalFilters from "@/components/ui/GlobalFilters";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import Icon from "@/components/ui/Icon";
import "../employees/css/Employees.css";
import "./HrSetting.css";
import HrSettingOverview from "./components/HrSettingOverview";
import { printColumns } from "./components/HrSettingColumns";
import HrSettingService from "@/services/HrSettingService";
import {
  filterFields,
  filterRows,
  numericFields,
  settingName,
} from "./hrSettingConfig";

const Viewer = lazy(() => import("@/components/ui/TablePdfViewer"));
/** Loads settings and coordinates filter, export, print, status, and retry state. */
export default function HrSettingIndex() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [draft, setDraft] = useState({ search: "", status: "" });
  const [query, setQuery] = useState({ search: "", status: "" });
  const [print, setPrint] = useState(false);
  const refresh = () => setRetry((value) => value + 1);

  // Fetch data whenever the user refreshes; ignore stale results after unmount.
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    new HrSettingService()
      .getAll()
      .then((data) => {
        if (active) setRows(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (active) setError("Unable to load HR settings. Please retry.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [retry]);

  // Recompute visible rows only when source records or submitted filters change.
  const filtered = useMemo(() => filterRows(rows, query), [rows, query]);
  const csv = filtered.map((row) => ({
    ID: row.id,
    ...Object.fromEntries(
      numericFields.map(([key, label]) => [label, row[key]])
    ),
    "Go date": row.goDate,
    Others: row.others,
    Note: row.note,
    "Created by": row.crBy,
    Status: row.status,
  }));
  const pdf = printColumns();
  const onSearch = () => {
    setQuery({ ...draft });
    setPrint(false);
  };
  const onReset = () => {
    const empty = { search: "", status: "" };
    setDraft(empty);
    setQuery(empty);
    setPrint(false);
  };

  return (
    <div className="employee-list-page hr-setting-page">
      <header className="employee-page-heading">
        <div>
          <h1>HR SETTINGS</h1>
          <p>
            Manage organization-wide rates, allowances and HR policy defaults.
          </p>
        </div>
        <Renderer permissions={[permissions.hrSetting.create]}>
          <Link className="employee-button primary" to="/hrsetting-create">
            <Icon icon="heroicons:plus" />
            Add HR setting
          </Link>
        </Renderer>
      </header>
      <GlobalFilters
        title="Find HR settings"
        columns={2}
        fields={filterFields(draft, setDraft)}
        loading={loading}
        onSearch={onSearch}
        onReset={onReset}
        onRefresh={refresh}
        actions={
          <>
            <ExportCSV data={csv} />
            <Renderer permissions={[permissions.hrSetting.print]}>
              <button
                type="button"
                className="global-filters-link global-filters-print"
                onClick={() => setPrint((value) => !value)}
                disabled={loading}
              >
                <Icon icon="heroicons:printer" />
                {print ? "Close Print" : "Print Viewer"}
              </button>
            </Renderer>
          </>
        }
      />
      {error && (
        <div role="alert" className="employee-error">
          {error}
          <button type="button" onClick={refresh}>
            Retry
          </button>
        </div>
      )}
      {print ? (
        <Renderer permissions={[permissions.hrSetting.print]}>
          <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
            <Viewer
              title="HR Settings"
              filename="hr-settings.pdf"
              data={filtered}
              columns={pdf.columns}
              detailFields={pdf.detailFields}
              getRowLabel={settingName}
            />
          </Suspense>
        </Renderer>
      ) : (
        <HrSettingOverview
          rows={filtered}
          query={query}
          loading={loading}
          onRefresh={refresh}
        />
      )}
    </div>
  );
}
