import GlobalFilters from "@/components/ui/GlobalFilters";
import { getInputPlaceholder } from "@/components/ui/inputPlaceholder";
import PayrollService from "@/services/PayrollService";
import React, { lazy, Suspense, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import PayrollGroupStatus from "./components/PayrollGroupStatus";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import usePayrollSummaryDetails from "./hooks/usePayrollSummaryDetails";
import Icon from "@/components/ui/Icon";
import {
  employeeName,
  value,
  money,
  monthLabel,
  statusOptions,
  detailFields,
} from "./payrollFields";
import { pdfColumns } from "./payrollPdfColumns";
import { bulkEditable, groupStatus, groupLocked } from "./payrollSummaryFields";
import "../circular/CircularIndex.css";
import "../employees/css/Employees.css";
import "@/components/ui/FormSurface.css";
import "@/components/ui/BackButton.css";
import "./Payroll.css";
import PayrollGroupTable from "./components/PayrollGroupTable";
const Viewer = lazy(() => import("@/components/ui/TablePdfViewer"));
export function PayrollSummaryDetailsContent({
  month,
  sectorId,
  edit = false,
  initialPrint = false,
  initialRows,
}) {
  // Data ও update flow hook-এ থাকে; এই অংশ column ও page composition সামলায়।
  const model = usePayrollSummaryDetails({
    month,
    sectorId,
    initialRows,
    initialPrint,
  });
  const {
    canEdit,
    rows,
    loading,
    error,
    setRetry,
    saving,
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
  } = model;
  const table = (
    <PayrollGroupTable
      readOnly={!edit}
      query={query}
      saving={saving}
      canEdit={canEdit}
      onChange={changeRow}
      visible={visible}
      loading={loading}
      rows={rows}
      totals={(key) => money(totals(key))}
      employeeName={employeeName}
    />
  );
  const pdf = (
    <Renderer permissions={[permissions.payroll.print]}>
      <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
        <Viewer
          title={`Payroll Group · ${title}`}
          filename="payroll-group.pdf"
          columns={pdfColumns}
          data={visible.map((row, index) => ({ ...row, _sn: index + 1 }))}
          detailFields={detailFields}
          maxDetailColumns={4}
          getRowLabel={employeeName}
          summarySections={[{
            title: "Payroll summary", inline: true, fontSize: 6, separator: " | ",
            fields: sections.flatMap((section) => section.fields),
          }]}
        />
      </Suspense>
    </Renderer>
  );
  const approval = (
    <Renderer permissions={[permissions.payroll.approved]}>
      <PayrollGroupStatus rows={rows} month={month} sectorId={sectorId} loading={loading || saving}
        onSuccess={() => setRetry((current) => current + 1)} />
    </Renderer>
  );
  return (
    <div
      className={
        edit ? "employee-form-page payroll-generate-page" : "circular-workspace employee-workspace payroll-generate-page"
      }
    >
      <header
        className={edit ? "employee-page-heading" : "circular-page-heading"}
      >
        <div>
          <h1>{edit ? "EDIT PAYROLL GROUP" : "PAYROLL GROUP DETAILS"}</h1>
          <p>{title}</p>
        </div>
        <div className="employee-heading-actions">
          <Link
            className="employee-button back-arrow-button"
            to="/payroll-summaries"
          >
            <span className="back-arrow-icon">
              <Icon icon="heroicons:arrow-left" />
            </span>
            Back
          </Link>
          <Renderer permissions={[permissions.payroll.print]}>
            <button
              type="button"
              className="employee-button"
              disabled={!rows.length}
              onClick={() => setPrint((current) => !current)}
            >
              <Icon icon="heroicons:printer" />
              {print ? "Close Print" : "Print Viewer"}
            </button>
          </Renderer>
          {!edit && (
            <Renderer permissions={[permissions.payroll.update]}>
              <Link
                className="employee-button primary"
                to={`/edit-payrolls?${new URLSearchParams({ month: month || "", sectorId: sectorId || "" })}`}
              >
                <Icon icon="heroicons:pencil-square" />
                Edit
              </Link>
            </Renderer>
          )}
        </div>
      </header>
      {error && (
        <div role="alert" className="employee-error">
          {error}
          {valid && (
            <button
              type="button"
              disabled={loading || saving}
              onClick={refresh}
            >
              Retry
            </button>
          )}
        </div>
      )}
      <GlobalFilters
        title={edit ? "Find employees to edit" : "Find employees in this payroll group"}
        fields={[{
          key: "employee", label: "Employee name or ID", value: filter,
          onChange: setFilter, placeholder: "Search employee",
        }]}
        loading={loading || saving}
        onSearch={() => setQuery(filter)}
        onReset={() => { setFilter(""); setQuery(""); }}
        onRefresh={refresh}
      />
      {!edit && approval}
      {print ? pdf : table}
      {edit && <form onSubmit={submit}>
        <footer className="employee-form-footer">
          <span>{rows.length} payroll records · {title}</span>
          <Renderer permissions={[permissions.payroll.update]}>
            <button type="submit" className="employee-button primary"
              disabled={loading || saving || !canEdit || !valid || !dirty || !rows.length}>
              {saving ? "Updating…" : "Update payrolls"}
              <Icon icon="heroicons:check" />
            </button>
          </Renderer>
        </footer>
      </form>}

    </div>
  );
}
export default function PayrollSummaryDetails({
  edit = false,
  initialPrint = false,
  initialRows,
}) {
  const [params] = useSearchParams();
  const month = params.get("month") || "",
    sectorId = params.get("sectorId") || "";
  return (
    <PayrollSummaryDetailsContent
      key={`${month}-${sectorId}-${edit}`}
      month={month}
      sectorId={sectorId}
      edit={edit}
      initialPrint={initialPrint}
      initialRows={initialRows}
    />
  );
}
