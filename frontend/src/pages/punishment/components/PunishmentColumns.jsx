import React, { useState } from "react";
import { useSelector } from "react-redux";
import AuthorizationService from "@/services/AuthorizationService";
import PunishmentService from "@/services/PunishmentService";
import TableActionMenu from "@/components/ui/TableActionMenu";
import GlobalStatusUpdate from "@/components/ui/GlobalStatusUpdate";
import GlobalDeleteConfirmation from "@/components/ui/GlobalDeleteConfirmation";
import permissions from "@/constant/permissions";
import {
  employeeName,
  value,
  dateLabel,
  money,
  person,
  statusOptions,
} from "../punishmentFields";
// Status permission, creator ও approver metadata-সহ দেখায়।
function StatusCell({ row, refresh }) {
  const { user } = useSelector((state) => state.auth),
    can = new AuthorizationService(user || null).canRender(
      [permissions.punishment.approved],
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
            title="Punishment status update"
            recordLabel={employeeName(row)}
            options={statusOptions}
            onUpdate={(id, status) =>
              new PunishmentService().updateStatus(id, status)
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
// Permission অনুসারে status/view/edit/delete action ও modal state রাখে।
function Actions({ row, refresh }) {
  const { user } = useSelector((state) => state.auth),
    auth = new AuthorizationService(user || null);
  const can = (permission) =>
    auth.canRender([permission], user?.permissions || []);
  const [statusOpen, setStatusOpen] = useState(false),
    [deleteOpen, setDeleteOpen] = useState(false);
  const items = [
    {
      label: "Status",
      icon: "heroicons:arrow-path",
      onClick: () => setStatusOpen(true),
      permission: permissions.punishment.approved,
    },
    {
      label: "View",
      icon: "heroicons:eye",
      to: "/punishment-details/" + row.id,
      permission: permissions.punishment.read,
    },
    {
      label: "Edit",
      icon: "heroicons:pencil-square",
      to: "/punishment-edit/" + row.id,
      permission: permissions.punishment.update,
    },
    {
      label: "Delete",
      icon: "heroicons:trash",
      danger: true,
      onClick: () => setDeleteOpen(true),
      permission: permissions.punishment.delete,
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
        title="Punishment status update"
        recordLabel={employeeName(row)}
        options={statusOptions}
        open={statusOpen}
        setOpen={setStatusOpen}
        hideTrigger
        onUpdate={(id, status) =>
          new PunishmentService().updateStatus(id, status)
        }
        onSuccess={refresh}
      />
      <GlobalDeleteConfirmation
        id={row.id}
        name={employeeName(row)}
        title="Delete punishment"
        open={deleteOpen}
        setOpen={setDeleteOpen}
        hideTrigger
        onDelete={(id) => new PunishmentService().delete(id)}
        onSuccess={refresh}
      />
    </>
  );
}
// Employee, punishment amount, date, approval status ও actions columns দেয়।
export default function usePunishmentColumns(refresh) {
  return [
    {
      name: "Employee",
      width: "19%",
      sortable: true,
      selector: employeeName,
      cell: (row) => (
        <div className="employee-cell">
          <strong>{employeeName(row)}</strong>
          <small>{value(row.employee?.emp_id)}</small>
        </div>
      ),
    },
    {
      total: { Amount: "punishmentAmount" },
      name: "Punishment",
      width: "16%",
      sortable: true,
      selector: (row) => row.punishmentType,
      cell: (row) => (
        <div className="employee-cell">
          <strong>{value(row.punishmentType)}</strong>
          <small>
            {row.punishmentAmount == null || row.punishmentAmount === ""
              ? "—"
              : money(row.punishmentAmount)}
          </small>
        </div>
      ),
    },
    {
      name: "Date",
      width: "12%",
      sortable: true,
      selector: (row) => row.date,
      cell: (row) => <span>{dateLabel(row.date)}</span>,
    },
    {
      name: "Offense",
      width: "21%",
      cell: (row) => <span>{value(row.offense)}</span>,
    },
    {
      name: "Status / Approval",
      width: "22%",
      cell: (row) => <StatusCell row={row} refresh={refresh} />,
    },
    {
      name: "Actions",
      width: "10%",
      cell: (row) => <Actions row={row} refresh={refresh} />,
    },
  ];
}
