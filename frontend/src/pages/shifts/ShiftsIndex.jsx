import React, { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import GlobalFilters from "@/components/ui/GlobalFilters";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import Icon from "@/components/ui/Icon";
import TableActionMenu from "@/components/ui/TableActionMenu";
import GlobalDeleteConfirmation from "@/components/ui/GlobalDeleteConfirmation";
import AuthorizationService from "@/services/AuthorizationService";
import ShiftService from "@/services/ShiftService";
import DepartmentService from "@/services/DepartmentService";
import SectorService, { sectorLabel } from "@/services/SectorService";
import { sectorLabelOf } from "../../utils/sectorDisplay.js";
import "../employees/css/Employees.css";
import "./Shift.css";

const Viewer = lazy(() => import("@/components/ui/TablePdfViewer"));
const text = (value) => (value == null || value === "" ? "—" : String(value));
const shiftName = (row) => row?.shiftName || `Shift #${row?.id ?? ""}`;
const clock = (value) => (value ? String(value).slice(0, 5) : "—");
function Actions({ row, onSuccess }) {
  const { user } = useSelector((s) => s.auth),
    auth = new AuthorizationService(user || null),
    can = (k) =>
      auth.canRender([permissions.shift[k]], user?.permissions || []),
    [remove, setRemove] = useState(false);
  const items = [
    {
      key: "read",
      label: "View",
      icon: "heroicons:eye",
      to: `/shift-details/${row.id}`,
    },
    {
      key: "update",
      label: "Edit",
      icon: "heroicons:pencil-square",
      to: `/shift-edit/${row.id}`,
    },
    {
      key: "delete",
      label: "Delete",
      icon: "heroicons:trash",
      danger: true,
      onClick: () => setRemove(true),
    },
  ].filter((item) => can(item.key));
  return (
    <>
      <TableActionMenu label={`Actions for ${shiftName(row)}`} items={items} />
      {can("delete") && (
        <GlobalDeleteConfirmation
          open={remove}
          setOpen={setRemove}
          hideTrigger
          id={row.id}
          name={shiftName(row)}
          onDelete={(id) => new ShiftService().delete(id)}
          onSuccess={onSuccess}
        />
      )}
    </>
  );
}
export default function ShiftsIndex() {
  const [rows, setRows] = useState([]),
    [departments, setDepartments] = useState([]),
    [sectors, setSectors] = useState([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [optionError, setOptionError] = useState(""),
    [retry, setRetry] = useState(0),
    [draft, setDraft] = useState({ name: "", departmentId: "", sectorId: "" }),
    [query, setQuery] = useState({ name: "", departmentId: "", sectorId: "" }),
    [print, setPrint] = useState(false);
  const refresh = () => setRetry((n) => n + 1);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    new ShiftService()
      .getAll()
      .then((data) => {
        if (active) setRows(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (active) setError("Unable to load shifts. Please retry.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [retry]);
  useEffect(() => {
    let active = true;
    setOptionError("");
    Promise.all([
      new DepartmentService().getAll(),
      new SectorService().getAll(),
    ])
      .then(([deps, secs]) => {
        if (active) {
          setDepartments(
            (Array.isArray(deps) ? deps : []).map((row) => ({
              value: String(row.id),
              label: row.name || `Department ${row.id}`,
            }))
          );
          setSectors(
            (Array.isArray(secs) ? secs : []).map((row) => ({
              value: String(row.id),
              label: sectorLabel(row),
              code: row.sectorCode,
            }))
          );
        }
      })
      .catch(() => {
        if (active)
          setOptionError("Department or sector choices could not be loaded.");
      });
    return () => {
      active = false;
    };
  }, [retry]);
  const fields = [
    { key: "name", label: "Shift name", placeholder: "Search shift name" },
    {
      key: "departmentId",
      label: "Department",
      type: "select",
      placeholder: "All departments",
      options: departments,
    },
    {
      key: "sectorId",
      label: "Sector",
      type: "select",
      placeholder: "All sectors",
      options: sectors,
    },
  ].map((field) => ({
    ...field,
    value: draft[field.key],
    onChange: (value) => setDraft((old) => ({ ...old, [field.key]: value })),
  }));
  const filtered = useMemo(() => {
    const term = query.name.trim().toLowerCase();
    return rows.filter(
      (row) =>
        (!term ||
          String(row.shiftName || "")
            .toLowerCase()
            .includes(term)) &&
        (!query.departmentId ||
          String(row.department?.id ?? row.departmentId ?? "") ===
            query.departmentId) &&
        (!query.sectorId ||
          String(row.sector?.id ?? row.sectorId ?? "") === query.sectorId)
    );
  }, [rows, query]);
  const columns = [
    {
      name: "Shift",
      minWidth: "220px",
      sortable: true,
      selector: (r) => r.shiftName,
      cell: (r) => (
        <div className="shift-name-cell">
          <strong>{shiftName(r)}</strong>
          <p>Shift #{r.id}</p>
        </div>
      ),
    },
    {
      name: "Department",
      minWidth: "180px",
      sortable: true,
      selector: (r) => r.department?.name || "—",
    },
    {
      name: "Sector",
      minWidth: "180px",
      sortable: true,
      selector: (r) => r.sector?.name || "—",
      cell: (r) => sectorLabelOf(r.sector),
    },
    {
      name: "Start time",
      width: "130px",
      sortable: true,
      selector: (r) => clock(r.startTime),
    },
    {
      name: "End time",
      width: "130px",
      sortable: true,
      selector: (r) => clock(r.endTime),
    },
    {
      name: "Actions",
      width: "90px",
      cell: (r) => <Actions row={r} onSuccess={refresh} />,
    },
  ];
  const csv = filtered.map((row) => ({
    ID: row.id,
    Shift: row.shiftName,
    Department: row.department?.name,
    Sector: sectorLabelOf(row.sector),
    "Start time": clock(row.startTime),
    "End time": clock(row.endTime),
  }));
  const pdfColumns = [
      {
        key: "shift",
        label: "Shift",
        width: "25%",
        lines: (r) => [shiftName(r), `ID: ${text(r.id)}`],
      },
      {
        key: "department",
        label: "Department",
        width: "20%",
        lines: (r) => [text(r.department?.name)],
      },
      {
        key: "sector",
        label: "Sector",
        width: "20%",
        lines: (r) => [sectorLabelOf(r.sector)],
      },
      {
        key: "start",
        label: "Start time",
        width: "15%",
        lines: (r) => [clock(r.startTime)],
      },
      {
        key: "end",
        label: "End time",
        width: "20%",
        lines: (r) => [clock(r.endTime)],
      },
    ],
    detailFields = pdfColumns.map((column) => ({
      label: column.label,
      value: (row) => column.lines(row).join(" · "),
    }));
  return (
    <div className="employee-list-page shift-page">
      <header className="employee-page-heading">
        <div>
          <h1>SHIFTS</h1>
          <p>
            Manage shift schedules and their department and sector assignments.
          </p>
        </div>
        <Renderer permissions={[permissions.shift.create]}>
          <Link className="employee-button primary" to="/shift-create">
            <Icon icon="heroicons:plus" />
            Add shift
          </Link>
        </Renderer>
      </header>
      <GlobalFilters
        title="Find shifts"
        columns={3}
        fields={fields}
        loading={loading}
        onSearch={() => {
          setQuery({ ...draft });
          setPrint(false);
        }}
        onReset={() => {
          const empty = { name: "", departmentId: "", sectorId: "" };
          setDraft(empty);
          setQuery(empty);
          setPrint(false);
        }}
        onRefresh={refresh}
        actions={
          <>
            <ExportCSV data={csv} />
            <Renderer permissions={[permissions.shift.print]}>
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
      {optionError && (
        <div role="status" className="shift-option-notice">
          {optionError}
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
        <Renderer permissions={[permissions.shift.print]}>
          <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
            <Viewer
              title="Shift Schedule"
              filename="shifts.pdf"
              data={filtered}
              columns={pdfColumns}
              detailFields={detailFields}
              getRowLabel={shiftName}
            />
          </Suspense>
        </Renderer>
      ) : (
        <GlobalTable
          key={JSON.stringify(query)}
          title="Shift Overview"
          description="Shift timings by department and sector."
          data={filtered}
          columns={columns}
          loading={loading}
          summary={
            <>
              <span>
                <strong>{filtered.length}</strong> Shifts
              </span>
              <span>
                <strong>
                  {
                    new Set(
                      filtered
                        .map((r) => r.sector?.id ?? r.sectorId)
                        .filter(Boolean)
                    ).size
                  }
                </strong>{" "}
                Sectors
              </span>
              <span>
                <strong>
                  {
                    new Set(
                      filtered
                        .map((r) => r.department?.id ?? r.departmentId)
                        .filter(Boolean)
                    ).size
                  }
                </strong>{" "}
                Departments
              </span>
            </>
          }
          emptyMessage="No shifts match these filters."
        />
      )}
    </div>
  );
}
