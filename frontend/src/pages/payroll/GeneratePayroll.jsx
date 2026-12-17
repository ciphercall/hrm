import PayrollEmployeeTable from "./components/PayrollEmployeeTable";
import ReactSelect from "react-select";
import React, { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import PayrollService from "@/services/PayrollService";
import SectorService, { sectorLabel } from "@/services/SectorService";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import createAppAlert from "@/components/ui/createAppAlert";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import Icon from "@/components/ui/Icon";
import {
  employeeName,
  money,
  value,
  dateLabel,
  recalculateGenerated,
  personName,
} from "./payrollFields";
import { pdfColumns } from "./payrollPdfColumns";
import "../employees/css/Employees.css";
import "@/components/ui/FormSurface.css";
import "@/components/ui/BackButton.css";
import "./Payroll.css";
const Viewer = lazy(() => import("@/components/ui/TablePdfViewer"));
export default function GeneratePayroll() {
  const navigate = useNavigate(),
    running = useRef(false),
    request = useRef(0);
  const [form, setForm] = useState({ sector: "", month: "" }),
    [applied, setApplied] = useState(null),
    [sectors, setSectors] = useState([]),
    [choiceError, setChoiceError] = useState(""),
    [retry, setRetry] = useState(0),
    [rows, setRows] = useState([]),
    [paymentView, setPaymentView] = useState("bank"),
    [loading, setLoading] = useState(false),
    [saving, setSaving] = useState(false),
    [error, setError] = useState(""),
    [print, setPrint] = useState(false);
  useEffect(
    () => () => {
      request.current += 1;
    },
    []
  );
  useEffect(() => {
    let active = true;
    new SectorService()
      .getSecList()
      .then((list) => {
        if (active) {
          setSectors(
            (list || []).map((row) => ({
              value: String(row.id),
              label: sectorLabel(row),
              code: row.sectorCode,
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
  function changeRow(id, key, input) {
    setRows((current) =>
      current.map((row) =>
        row._draftId === id ? recalculateGenerated(row, key, input) : row
      )
    );
  }
  async function generate(event) {
    event.preventDefault();
    if (running.current) return;
    if (!form.sector || !/^\d{4}-(0[1-9]|1[0-2])$/.test(form.month)) {
      setError("Select a sector and a valid payroll month.");
      return;
    }
    running.current = true;
    const token = ++request.current;
    try {
      if (rows.length) {
        const answer = await createAppAlert().fire({
          icon: "question",
          title: "Generate payroll again?",
          text: "This will replace the current payroll preview and its adjustments.",
          showCancelButton: true,
          confirmButtonText: "Generate again",
          cancelButtonText: "Cancel",
        });
        if (!answer.isConfirmed || token !== request.current) return;
      }
      setLoading(true);
      setError("");
      const data = await new PayrollService().generatePayroll(
        form.month,
        form.sector
      );
      if (token !== request.current) return;
      const generatedRows = (data || []).map((row, index) => ({
          ...row,
          serviceBill: row.serviceBill ?? 0,
          _sn: index + 1,
          _draftId: index,
        }));
      setRows(generatedRows);
      setPaymentView(
        generatedRows.some(
          (row) => String(row.paymentMethod).toLowerCase() === "bank"
        )
          ? "bank"
          : "other"
      );
      setApplied({
        ...form,
        sectorName:
          sectors.find((row) => row.value === form.sector)?.label ||
          form.sector,
      });
      setPrint(false);
    } catch (err) {
      if (token === request.current)
        setError(
          err?.response?.data?.message ||
            "Unable to prepare payroll. Please retry."
        );
    } finally {
      if (token === request.current) {
        running.current = false;
        setLoading(false);
      }
    }
  }
  async function savePayroll() {
    if (running.current || !rows.length || !applied || periodChanged) return;
    running.current = true;
    setSaving(true);
    setError("");
    try {
      const order = [
        ...rows.filter(
          (row) => String(row.paymentMethod).toLowerCase() === "bank"
        ),
        ...rows.filter(
          (row) => String(row.paymentMethod).toLowerCase() !== "bank"
        ),
      ];
      const payroll = order.map(({ _draftId, _sn, ...row }) => row);
      const answer = await createAppAlert().fire({
        icon: "question",
        title: "Save generated payroll?",
        text: `Save ${rows.length} payroll records for ${applied.sectorName} · ${applied.month}?`,
        showCancelButton: true,
        confirmButtonText: "Yes, save payroll",
        cancelButtonText: "Cancel",
        focusCancel: true,
        showLoaderOnConfirm: true,
        allowOutsideClick: () => !Swal.isLoading(),
        allowEscapeKey: () => !Swal.isLoading(),
        preConfirm: async () => {
          try {
            await new PayrollService().makeDBEntries({
              payroll,
              sectorId: applied.sector,
              month: applied.month,
            });
            return true;
          } catch (err) {
            Swal.showValidationMessage(
              err?.response?.data?.message ||
                "Unable to save payroll. Please try again."
            );
            return false;
          }
        },
      });
      if (!answer.isConfirmed) return;
      toast.success("Payroll saved successfully");
      navigate("/payroll-summaries");
    } catch (err) {
      setError(
        err?.response?.data?.message || "Unable to save payroll. Please retry."
      );
    } finally {
      running.current = false;
      setSaving(false);
    }
  }
  const periodChanged = Boolean(
    applied && (form.sector !== applied.sector || form.month !== applied.month)
  );

  const total = (key) =>
    rows.reduce((sum, row) => sum + (Number(row[key]) || 0), 0);
  const bankRows = rows.filter(
    (row) => String(row.paymentMethod).toLowerCase() === "bank"
  );
  const otherPaymentRows = rows.filter(
    (row) => String(row.paymentMethod).toLowerCase() !== "bank"
  );
  const summaries = [
    {
      title: "Payroll period",
      fields: [
        { label: "Sector", value: applied?.sectorName || "—" },
        { label: "Month", value: applied?.month || "—" },
      ],
    },
    {
      title: "Payroll totals",
      fields: [
        { label: "Employees", value: rows.length },
        { label: "Gross salary", value: money(total("sGross")) },
        { label: "Net pay", value: money(total("netPay")) },
        { label: "Net receivable", value: money(total("netReceivable")) },
      ],
    },
  ];
  return (
    <div className="employee-form-page payroll-generate-page">
      <header className="employee-page-heading">
        <div>
          <h1>GENERATE PAYROLL</h1>
          <p>Generate payroll, adjust payments and save from one page.</p>
        </div>
        <div className="employee-heading-actions">
          <Link className="employee-button back-arrow-button" to="/payroll">
            <span className="back-arrow-icon">
              <Icon icon="heroicons:arrow-left" />
            </span>
            Back
          </Link>
          {applied && (
            <Renderer permissions={[permissions.payroll.print]}>
              <button
                type="button"
                className="employee-button"
                disabled={loading || saving}
                onClick={() => setPrint((current) => !current)}
              >
                <Icon icon="heroicons:printer" />
                {print ? "Close Print" : "Print Viewer"}
              </button>
            </Renderer>
          )}
        </div>
      </header>
      <section className="employee-form-content payroll-generation-panel payroll-generate-content">
        <header>
          <h2>Payroll period & adjustments</h2>
          <p>
            Select a sector and month, generate the preview, then adjust
            employee payments below.
          </p>
        </header>
        {error && (
          <div role="alert" className="employee-error">
            {error}
          </div>
        )}
        {choiceError && (
          <div role="alert" className="employee-error">
            {choiceError}
            <button
              type="button"
              onClick={() => setRetry((current) => current + 1)}
            >
              Retry sectors
            </button>
          </div>
        )}
        <form onSubmit={generate}>
          <fieldset disabled={loading || saving}>
            <div className="payroll-generate-controls">
              <div className="employee-form-field">
                <label htmlFor="payroll-generate-sector">Sector *</label>
                <ReactSelect
                  inputId="payroll-generate-sector"
                  instanceId="payroll-generate-sector"
                  className="react-select"
                  classNamePrefix="select"
                  required
                  isSearchable
                  isDisabled={loading || saving}
                  options={sectors}
                  value={
                    sectors.find((row) => row.value === form.sector) || null
                  }
                  onChange={(option) =>
                    setForm((current) => ({
                      ...current,
                      sector: option?.value ?? "",
                    }))
                  }
                  placeholder="Select sector"
                />
              </div>
              <div className="employee-form-field">
                <label htmlFor="payroll-generate-month">Payroll month *</label>
                <input
                  id="payroll-generate-month"
                  type="month"
                  required
                  value={form.month}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      month: event.target.value,
                    }))
                  }
                />
              </div>
              <button type="submit" className="employee-button primary">
                {loading
                  ? "Generating…"
                  : applied
                    ? "Regenerate preview"
                    : "Generate preview"}
                <Icon icon="heroicons:arrow-path" />
              </button>
            </div>
          </fieldset>
        </form>
        {periodChanged && (
          <p role="status" className="payroll-period-notice">
            The sector or month has changed. Generate a new preview before
            saving. The current preview is for {applied.sectorName} ·{" "}
            {applied.month}.
          </p>
        )}
        {applied && (
          <dl className="payroll-review payroll-generate-totals">
            {summaries
              .flatMap((section) => section.fields)
              .map((field) => (
                <div key={field.label}>
                  <dt>{field.label}</dt>
                  <dd>{field.value}</dd>
                </div>
              ))}
          </dl>
        )}
        {print && applied ? (
          <Renderer permissions={[permissions.payroll.print]}>
            <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
              <Viewer
                title={`Payroll Preview · ${applied.sectorName} · ${applied.month}`}
                filename="payroll-preview.pdf"
                columns={pdfColumns}
                totalRows={rows.length}
                data={rows.map((row, index) => ({
                  ...row,
                  _sn: index + 1,
                  month: row.month || applied.month,
                  sector: row.sector || { name: applied.sectorName },
                }))}
                getRowLabel={employeeName}
              />
            </Suspense>
          </Renderer>
        ) : (
          <PayrollEmployeeTable rows={rows} loading={loading} saving={saving} editable
            onChange={changeRow} month={applied?.month || ""} paymentView={paymentView} onPaymentViewChange={setPaymentView} />
        )}

        <footer className="employee-form-footer">
          <span>
            {applied
              ? `${rows.length} payroll records · ${applied.sectorName} · ${applied.month}`
              : "Generate a preview to prepare employee payroll."}
          </span>
          <button
            type="button"
            className="employee-button primary"
            disabled={
              loading || saving || !rows.length || !applied || periodChanged
            }
            onClick={savePayroll}
          >
            {saving ? "Saving…" : "Save payroll"}
            <Icon icon="heroicons:check" />
          </button>
        </footer>
      </section>
    </div>
  );
}
