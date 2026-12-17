import React, { useState } from "react";
import { useSelector } from "react-redux";
import AuthorizationService from "@/services/AuthorizationService";
import TerminationService from "@/services/TerminationService";
import TableActionMenu from "@/components/ui/TableActionMenu";
import GlobalStatusUpdate from "@/components/ui/GlobalStatusUpdate";
import GlobalDeleteConfirmation from "@/components/ui/GlobalDeleteConfirmation";
import permissions from "@/constant/permissions";
import {
  employeeName,
  sectorName,
  value,
  dateLabel,
  person,
  statusOptions,
} from "../terminationFields";

function DetailPairCell({ items }) {
  return (
    <div className="termination-detail-pair">
      {items.map(([label, content]) => (
        <span key={label}>
          <small>{label}</small>
          {content}
        </span>
      ))}
    </div>
  );
}
// Approval permission অনুযায়ী status select অথবা read-only status দেখায়।
function StatusCell({ row, refresh }) {
  const { user } = useSelector((state) => state.auth),
    can = new AuthorizationService(user || null).canRender(
      [permissions.termination.approved],
      user?.permissions || []
    );
  return (
    <div className="employee-cell">
      <span
        className="global-table-status"
        data-status={String(row.status || "")
          .trim()
          .toLowerCase()}
      >
        {can ? (
          <GlobalStatusUpdate
            details={row}
            label={row.status}
            title="Termination status update"
            recordLabel={employeeName(row)}
            options={statusOptions}
            onUpdate={(id, status) =>
              new TerminationService().updateStatus(id, status)
            }
            onSuccess={refresh}
          />
        ) : (
          <span className="btn">{value(row.status)}</span>
        )}
      </span>
      <small>By {person(row.crBy)}</small>
      <small>Approved by {person(row.appBy)}</small>
    </div>
  );
}
// Status, details, edit ও delete actions authorization অনুযায়ী দেখায়।
function Actions({ row, refresh }) {
  const { user } = useSelector((state) => state.auth),
    auth = new AuthorizationService(user || null),
    can = (permission) => auth.canRender([permission], user?.permissions || []);
  const [statusOpen, setStatusOpen] = useState(false),
    [deleteOpen, setDeleteOpen] = useState(false);
  const items = [
    {
      label: "Status",
      icon: "heroicons:arrow-path",
      onClick: () => setStatusOpen(true),
      permission: permissions.termination.approved,
    },
    {
      label: "View",
      icon: "heroicons:eye",
      to: "/termination-details/" + row.id,
      permission: permissions.termination.read,
    },
    {
      label: "Edit",
      icon: "heroicons:pencil-square",
      to: "/termination-edit/" + row.id,
      permission: permissions.termination.update,
    },
    {
      label: "Delete",
      icon: "heroicons:trash",
      danger: true,
      onClick: () => setDeleteOpen(true),
      permission: permissions.termination.delete,
    },
  ].filter((item) => can(item.permission));
  return (
    <>
      <TableActionMenu
        label={"Actions for " + employeeName(row)}
        items={items}
      />
      <GlobalStatusUpdate
        details={row}
        label={row.status}
        title="Termination status update"
        recordLabel={employeeName(row)}
        options={statusOptions}
        open={statusOpen}
        setOpen={setStatusOpen}
        hideTrigger
        onUpdate={(id, status) =>
          new TerminationService().updateStatus(id, status)
        }
        onSuccess={refresh}
      />
      <GlobalDeleteConfirmation
        id={row.id}
        name={employeeName(row)}
        title="Delete termination"
        open={deleteOpen}
        setOpen={setDeleteOpen}
        hideTrigger
        onDelete={(id) => new TerminationService().delete(id)}
        onSuccess={refresh}
      />
    </>
  );
}
// Employee/sector, type, dates, settlement, status ও row actions-এর columns দেয়।
export default function useTerminationColumns(refresh) {
  return [
    {
      name: "Employee & Sector",
      width: "14%",
      sortable: true,
      selector: employeeName,
      cell: (row) => (
        <div className="employee-cell">
          <strong>{employeeName(row)}</strong>
          <small>
            {value(row.employee?.emp_id)} · {sectorName(row)}
          </small>
        </div>
      ),
    },
    {
      name: "Termination type",
      width: "8%",
      cell: (row) => <strong>{value(row.terminationType)}</strong>,
    },
    {
      name: "Schedule",
      width: "13%",
      cell: (row) => (
        <div className="employee-cell">
          <strong>Notice {dateLabel(row.noticeDate)}</strong>
          <small>Termination {dateLabel(row.terminationDate)}</small>
        </div>
      ),
    },
    {
      name: "Final dues",
      width: "12%",
      cell: (row) => (
        <DetailPairCell
          items={[
            ["PF", value(row.pfStatus)],
            ["Salary", value(row.salaryStatus)],
          ]}
        />
      ),
    },
    {
      name: "Attendance & meal",
      width: "12%",
      cell: (row) => (
        <DetailPairCell
          items={[
            ["Attendance", value(row.attendanceStatus)],
            ["Meal", value(row.messStatus)],
          ]}
        />
      ),
    },
    {
      name: "Service & others",
      width: "12%",
      cell: (row) => (
        <DetailPairCell
          items={[
            ["Service", value(row.serviceStatus)],
            ["Others", value(row.others)],
          ]}
        />
      ),
    },
    {
      name: "Note",
      width: "12%",
      cell: (row) => (
        <span className="termination-note">{value(row.note)}</span>
      ),
    },
    {
      name: "Status / Approval",
      width: "12%",
      cell: (row) => <StatusCell row={row} refresh={refresh} />,
    },
    {
      name: "Actions",
      width: "5%",
      cell: (row) => <Actions row={row} refresh={refresh} />,
    },
  ];
}
