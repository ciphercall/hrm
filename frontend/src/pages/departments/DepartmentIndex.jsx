import React, { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import GlobalFilters from "@/components/ui/GlobalFilters";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import Icon from "@/components/ui/Icon";
import TableActionMenu from "@/components/ui/TableActionMenu";
import GlobalStatusUpdate from "@/components/ui/GlobalStatusUpdate";
import GlobalDeleteConfirmation from "@/components/ui/GlobalDeleteConfirmation";
import AuthorizationService from "@/services/AuthorizationService";
import DepartmentService from "@/services/DepartmentService";
import { useSelector } from "react-redux";
import "../employees/css/Employees.css";
import "./Department.css";

const Viewer = lazy(() => import("@/components/ui/TablePdfViewer"));
const statuses = [
  { value: "approved", label: "Approved" },
  { value: "declined", label: "Declined" },
];
const text = (value) => (value == null || value === "" ? "—" : String(value));

function DepartmentActions({ row, onSuccess }) {
  const { user } = useSelector((state) => state.auth);
  const auth = new AuthorizationService(user || null);
  const can = (key) =>
    auth.canRender([permissions.department[key]], user?.permissions || []);
  const [statusOpen, setStatusOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const items = [
    {
      key: "read",
      label: "View",
      icon: "heroicons:eye",
      to: `/department-details/${row.id}`,
    },
    {
      key: "update",
      label: "Edit",
      icon: "heroicons:pencil-square",
      to: `/department-edit/${row.id}`,
    },
    {
      key: "approved",
      label: "Update status",
      icon: "heroicons:adjustments-horizontal",
      onClick: () => setStatusOpen(true),
    },
    {
      key: "delete",
      label: "Delete",
      icon: "heroicons:trash",
      danger: true,
      onClick: () => setDeleteOpen(true),
    },
  ].filter((item) => can(item.key));
  return (
    <>
      <TableActionMenu
        label={`Actions for ${row.name || `department ${row.id}`}`}
        items={items}
      />
      {can("approved") && (
        <GlobalStatusUpdate
          details={row}
          options={statuses}
          title="Update department status"
          recordLabel={row.name}
          onUpdate={(id, status) =>
            new DepartmentService().updateStatus(id, status)
          }
          onSuccess={onSuccess}
          open={statusOpen}
          setOpen={setStatusOpen}
          hideTrigger
        />
      )}
      {can("delete") && (
        <GlobalDeleteConfirmation
          open={deleteOpen}
          setOpen={setDeleteOpen}
          hideTrigger
          id={row.id}
          name={row.name}
          onDelete={(id) => new DepartmentService().delete(id)}
          onSuccess={onSuccess}
        />
      )}
    </>
  );
}

export default function DepartmentIndex() {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [draft, setDraft] = useState({ name: "", depLocation: "", status: "" });
  const [query, setQuery] = useState({ name: "", depLocation: "", status: "" });
  const [print, setPrint] = useState(false);

  // Reload the department rows and keep request failures visible on the page.
  const getAll = async () => {
    setLoading(true);
    setError("");
    try {
      const rows = await new DepartmentService().getAll();
      setDepartments(Array.isArray(rows) ? rows : []);
    } catch {
      setError("Unable to load departments. Please retry.");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    getAll();
  }, [retry]);

  // Draft values remain separate so typing does not search until Search is pressed.
  const fields = [
    {
      key: "name",
      label: "Department name",
      placeholder: "Search department",
      value: draft.name,
      onChange: (value) => setDraft((old) => ({ ...old, name: value })),
    },
    {
      key: "depLocation",
      label: "Location",
      placeholder: "Search location",
      value: draft.depLocation,
      onChange: (value) => setDraft((old) => ({ ...old, depLocation: value })),
    },
    {
      key: "status",
      label: "Status",
      type: "select",
      placeholder: "All statuses",
      options: statuses,
      value: draft.status,
      onChange: (value) => setDraft((old) => ({ ...old, status: value })),
    },
  ];
  // Apply the three filters to the fetched list without duplicating row state.
  const filtered = useMemo(() => {
    const nameTerm = query.name.trim().toLowerCase();
    const locationTerm = query.depLocation.trim().toLowerCase();
    return departments.filter(
      (row) =>
        (!nameTerm ||
          String(row.name || "")
            .toLowerCase()
            .includes(nameTerm)) &&
        (!locationTerm ||
          String(row.depLocation || "")
            .toLowerCase()
            .includes(locationTerm)) &&
        (!query.status ||
          String(row.status || "").toLowerCase() === query.status)
    );
  }, [departments, query]);
  // Changing the retry key causes the effect above to fetch the list again.
  const refresh = () => setRetry((value) => value + 1);
  const columns = [
    {
      name: "Department",
      minWidth: "220px",
      sortable: true,
      selector: (row) => row.name,
      cell: (row) => (
        <div className="department-table-name">
          <strong>{row.name || "—"}</strong>
          <p>Department #{row.id}</p>
        </div>
      ),
    },
    {
      name: "Location",
      minWidth: "180px",
      sortable: true,
      selector: (row) => row.depLocation || "—",
    },
    {
      name: "Description",
      minWidth: "260px",
      selector: (row) => row.description || "—",
      cell: (row) => (
        <span className="department-description-cell">
          {text(row.description)}
        </span>
      ),
    },
    {
      name: "Status",
      width: "160px",
      cell: (row) => (
        <div
          className="global-table-status"
          data-status={String(row.status || "").toLowerCase()}
        >
          <Renderer
            permissions={[permissions.department.approved]}
            status={row.status}
          >
            <GlobalStatusUpdate
              details={row}
              options={statuses}
              title="Update department status"
              recordLabel={row.name}
              onUpdate={(id, status) =>
                new DepartmentService().updateStatus(id, status)
              }
              onSuccess={getAll}
              label={row.status}
            />
          </Renderer>
        </div>
      ),
    },
    {
      name: "Actions",
      width: "90px",
      cell: (row) => <DepartmentActions row={row} onSuccess={getAll} />,
    },
  ];

  // Keep export output aligned with the records currently shown by the filters.
  const csv = filtered.map((row) => ({
    ID: row.id,
    Department: row.name,
    Location: row.depLocation,
    Description: row.description,
    Status: row.status,
  }));
  const pdfColumns = [
    {
      key: "department",
      label: "Department",
      width: "25%",
      lines: (row) => [text(row.name), `ID: ${text(row.id)}`],
    },
    {
      key: "location",
      label: "Location",
      width: "20%",
      lines: (row) => [text(row.depLocation)],
    },
    {
      key: "description",
      label: "Description",
      width: "40%",
      lines: (row) => [text(row.description)],
    },
    {
      key: "status",
      label: "Status",
      width: "15%",
      lines: (row) => [text(row.status)],
    },
  ];

  return (
    <div className="employee-list-page department-page">
      <header className="employee-page-heading">
        <div>
          <h1>DEPARTMENTS</h1>
          <p>Manage department names, locations and status.</p>
        </div>
        <Renderer permissions={[permissions.department.create]}>
          <Link className="employee-button primary" to="/department-create">
            <Icon icon="heroicons:plus" />
            Add department
          </Link>
        </Renderer>
      </header>
      <GlobalFilters
        title="Find departments"
        columns={3}
        fields={fields}
        loading={loading}
        onSearch={() => {
          setQuery({ ...draft });
          setPrint(false);
        }}
        onReset={() => {
          const empty = { name: "", depLocation: "", status: "" };
          setDraft(empty);
          setQuery(empty);
          setPrint(false);
        }}
        onRefresh={refresh}
        actions={
          <>
            <ExportCSV data={csv} />
            <Renderer permissions={[permissions.department.print]}>
              <button
                type="button"
                className="global-filters-link global-filters-print"
                aria-pressed={print}
                disabled={loading}
                onClick={() => setPrint((value) => !value)}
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
        <Renderer permissions={[permissions.department.print]}>
          <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
            <Viewer
              title="Departments"
              filename="departments.pdf"
              data={filtered}
              columns={pdfColumns}
              detailFields={pdfColumns.map((column) => ({
                label: column.label,
                value: (row) => column.lines(row).join(" · "),
              }))}
              getRowLabel={(row) => row.name || `Department ${row.id}`}
            />
          </Suspense>
        </Renderer>
      ) : (
        <GlobalTable
          key={JSON.stringify(query)}
          title="Department Overview"
          description="Department records, locations and status."
          data={filtered}
          columns={columns}
          loading={loading}
          summary={
            <>
              <span>
                <strong>{filtered.length}</strong> Departments
              </span>
              <span>
                <strong>
                  {
                    filtered.filter(
                      (row) => String(row.status).toLowerCase() === "approved"
                    ).length
                  }
                </strong>{" "}
                Approved
              </span>
              <span>
                <strong>
                  {
                    filtered.filter(
                      (row) => String(row.status).toLowerCase() === "declined"
                    ).length
                  }
                </strong>{" "}
                Declined
              </span>
            </>
          }
          emptyMessage="No departments match these filters."
        />
      )}
    </div>
  );
}
