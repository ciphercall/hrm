import React, { lazy, Suspense } from "react";
import { AnimatePresence, motion } from "framer-motion";
import GlobalFilters from "@/components/ui/GlobalFilters";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import TableActionMenu from "@/components/ui/TableActionMenu";
import GlobalDeleteConfirmation from "@/components/ui/GlobalDeleteConfirmation";
import GlobalStatusUpdate from "@/components/ui/GlobalStatusUpdate";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Icon from "@/components/ui/Icon";
import SupervisorAssignmentForm from "./SupervisorAssignmentForm";
import SupervisorAssignmentDetails from "./SupervisorAssignmentDetails";
import useSupervisorAssignments from "./hooks/useSupervisorAssignments";
import {
  defaults,
  text,
  personLabel,
  leaderName,
  subordinateName,
  sectorName,
  statusOptions,
  pdfColumns,
} from "./supervisorFields";
import "../circular/CircularIndex.css";
import "../employees/css/Employees.css";
import "./AttendanceSupervisors.css";

const Viewer = lazy(() => import("@/components/ui/TablePdfViewer"));

// supervisor assignment filters-এর বর্তমান draft মান form controls-এ দেয়।
function buildFields(draft, setDraft, sectors) {
  return [
    {
      key: "sectorId",
      label: "Sector",
      type: "select",
      placeholder: "All sectors",
      options: sectors,
    },
    {
      key: "search",
      label: "Employee / note",
      placeholder: "Search leader, subordinate or note",
    },
    {
      key: "status",
      label: "Status",
      type: "select",
      placeholder: "All statuses",
      options: statusOptions,
    },
    { key: "from", label: "Effective from", type: "date" },
    { key: "to", label: "Effective from · to date", type: "date" },
  ].map((field) => ({
    ...field,
    value: draft[field.key],
    onChange: (value) =>
      setDraft((current) => ({ ...current, [field.key]: value })),
  }));
}

// selected filters-কে print viewer-এর summary section-এ রূপান্তর করে।
function buildSummary(fields, query, sectors) {
  return [
    {
      title: "Applied filters",
      fields: fields
        .filter((field) => query[field.key])
        .map((field) => ({
          label: field.label,
          value:
            field.key === "sectorId"
              ? sectors.find((option) => option.value === query.sectorId)
                  ?.label || query.sectorId
              : query[field.key],
        })),
    },
  ].filter((section) => section.fields.length);
}

// supervisor assignment list, edit/detail flow, status control ও print দেখায়।
export default function AttendanceSupervisorAssignmentsPage() {
  const state = useSupervisorAssignments();
  const {
    draft,
    setDraft,
    query,
    setQuery,
    rows,
    sectors,
    loading,
    error,
    setError,
    choiceError,
    choiceRetry,
    setChoiceRetry,
    print,
    setPrint,
    formOpen,
    setFormOpen,
    selected,
    setSelected,
    deactivating,
    setDeactivating,
    reduced,
    load,
    view,
    filtered,
    service,
  } = state;
  const fields = buildFields(draft, setDraft, sectors);
  const sections = buildSummary(fields, query, sectors);

  // assignment status update API করে সফল হলে বর্তমান sector-এর list refresh করে।
  const status = (row) => (
    <span className="supervisor-status-control" data-status={row.status}>
      <GlobalStatusUpdate
        details={row}
        label={row.status}
        title="Assignment status update"
        recordLabel={`${leaderName(row)} → ${subordinateName(row)}`}
        options={statusOptions}
        onUpdate={(id, nextStatus) =>
          nextStatus === "inactive"
            ? service.deleteSupervisorAssignment(id)
            : service.updateSupervisorAssignment(id, { status: nextStatus })
        }
        onSuccess={async () => {
          if (!(await load(query.sectorId))) throw Error("Refresh failed");
        }}
      />
    </span>
  );

  // actions menu-তে view এবং active assignment deactivation action দেখায়।
  const actions = (row) => (
    <TableActionMenu
      label={`Actions for assignment ${row.id}`}
      items={[
        { label: "View", icon: "heroicons:eye", onClick: () => view(row) },
        ...(row.status === "active" && !loading
          ? [
              {
                label: "Deactivate",
                icon: "heroicons:no-symbol",
                danger: true,
                onClick: () => setDeactivating(row),
              },
            ]
          : []),
      ]}
    />
  );

  // বিভিন্ন assignment field-কে table cell ও sort value-তে সাজায়।
  const columns = [
    {
      name: "Team leader",
      width: "18%",
      sortable: true,
      selector: leaderName,
      cell: (row) => (
        <div className="employee-cell">
          <strong>{leaderName(row)}</strong>
          <small>
            {text(
              row.leader?.emp_id ?? row.leader?.employeeId ?? row.leader?.id
            )}
          </small>
        </div>
      ),
    },
    {
      name: "Subordinate",
      width: "18%",
      sortable: true,
      selector: subordinateName,
      cell: (row) => (
        <div className="employee-cell">
          <strong>{subordinateName(row)}</strong>
          <small>
            {text(
              row.subordinate?.emp_id ??
                row.subordinate?.employeeId ??
                row.subordinate?.id
            )}
          </small>
        </div>
      ),
    },
    {
      name: "Sector & schedule",
      width: "22%",
      sortable: true,
      selector: (row) => row.effectiveFrom,
      cell: (row) => (
        <div className="employee-cell">
          <strong>{sectorName(row)}</strong>
          <small>From {text(row.effectiveFrom)}</small>
          <small>To {text(row.effectiveTo || "Open")}</small>
        </div>
      ),
    },
    {
      name: "Note",
      width: "20%",
      cell: (row) => <span className="supervisor-note-cell">{text(row.note)}</span>,
    },
    { name: "Status", width: "12%", cell: status },
    { name: "Actions", width: "10%", cell: actions },
  ];

  // create form save বা back হলে মূল list-এ ফিরে আসে।
  let content;
  if (formOpen)
    content = (
      <SupervisorAssignmentForm
        sectors={sectors}
        initialSector={query.sectorId}
        onBack={() => setFormOpen(false)}
        onSaved={() => {
          setFormOpen(false);
          void load(query.sectorId);
        }}
      />
    );
  else if (selected)
    content = (
      <>
        <SupervisorAssignmentDetails
          row={selected}
          status={status(selected)}
          onBack={() => setSelected(null)}
          actions={actions(selected)}
        />
        {error && (
          <div role="alert" className="employee-error">
            {error}
            <button
              type="button"
              disabled={loading}
              onClick={() => load(query.sectorId)}
            >
              Retry
            </button>
          </div>
        )}
      </>
    );
  else
    content = (
      <div className="circular-workspace employee-workspace supervisor-workspace">
        <header className="circular-page-heading">
          <div>
            <h1>ATTENDANCE SUPERVISORS</h1>
            <p>Manage team leader reporting lines for attendance approvals.</p>
          </div>
          <button
            type="button"
            className="employee-button primary"
            disabled={!sectors.length}
            onClick={() => {
              setFormOpen(true);
              window.scrollTo({
                top: 0,
                behavior: reduced ? "instant" : "smooth",
              });
            }}
          >
            <Icon icon="heroicons:plus" />
            Add Assignment
          </button>
        </header>
        <GlobalFilters
          title="Find supervisor assignments"
          fields={fields}
          loading={loading || !!deactivating}
          onSearch={() => {
            if (draft.from && draft.to && draft.from > draft.to) {
              setError("To date must be on or after From date.");
              return;
            }
            setError("");
            setQuery({ ...draft });
          }}
          onReset={() => {
            const next = defaults();
            setDraft(next);
            setQuery(next);
            setError("");
          }}
          onRefresh={() => load(query.sectorId)}
          actions={
            <>
              <ExportCSV
                data={filtered.map((row) => ({
                  "Assignment ID": row.id,
                  "Team leader": personLabel(row.leader),
                  Subordinate: personLabel(row.subordinate),
                  Sector: sectorName(row),
                  "Effective from": row.effectiveFrom,
                  "Effective to": row.effectiveTo || "Open",
                  Note: row.note,
                  Status: row.status,
                }))}
              />
              <button
                type="button"
                className="global-filters-link global-filters-print"
                aria-pressed={print}
                onClick={() => setPrint((current) => !current)}
              >
                <Icon icon={print ? "heroicons:x-mark" : "heroicons:printer"} />
                {print ? "Close Print" : "Print Viewer"}
              </button>
            </>
          }
        />
        {choiceError && (
          <div className="employee-error" role="alert">
            {choiceError}
            <button
              type="button"
              onClick={() => setChoiceRetry((current) => current + 1)}
            >
              Retry sectors
            </button>
          </div>
        )}
        {error && (
          <div role="alert" className="employee-error">
            {error}
            <button
              type="button"
              disabled={loading}
              onClick={() => load(query.sectorId)}
            >
              Retry
            </button>
          </div>
        )}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={print ? "print" : "table"}
            initial={reduced ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
          >
            {print ? (
              <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
                <Viewer
                  title="Supervisor Assignment Report"
                  filename="attendance-supervisors.pdf"
                  columns={pdfColumns}
                  data={filtered}
                  getRowLabel={subordinateName}
                  summarySections={sections}
                />
              </Suspense>
            ) : (
              <GlobalTable
                showColumnTotals
                key={JSON.stringify(query)}
                title="Supervisor Assignment Overview"
                description="Search covers up to 100 assignments returned for the selected sector."
                data={filtered}
                columns={columns}
                loading={loading}
                getRowLabel={subordinateName}
                summary={
                  <>
                    <span>
                      <strong>{filtered.length}</strong> Assignments
                    </span>
                    <span>
                      <strong>
                        {
                          filtered.filter((row) => row.status === "active")
                            .length
                        }
                      </strong>{" "}
                      Active
                    </span>
                    <span>
                      <strong>
                        {
                          filtered.filter((row) => row.status === "inactive")
                            .length
                        }
                      </strong>{" "}
                      Inactive
                    </span>
                  </>
                }
              />
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    );

  return (
    <>
      {content}
      <GlobalDeleteConfirmation
        id={deactivating?.id}
        name={`${leaderName(deactivating || {})} → ${subordinateName(deactivating || {})}`}
        title="Deactivate assignment"
        actionLabel="Deactivate"
        description="Deactivate this reporting line? This subordinate will become available for a new assignment."
        open={!!deactivating}
        setOpen={(open) => {
          if (!open) setDeactivating(null);
        }}
        hideTrigger
        onDelete={(id) => service.deleteSupervisorAssignment(id)}
        onSuccess={async () => {
          if (!(await load(query.sectorId))) throw Error("Refresh failed");
        }}
      />
    </>
  );
}
