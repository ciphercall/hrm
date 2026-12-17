import React, { useState } from "react";
import { useSelector } from "react-redux";
import AuthorizationService from "@/services/AuthorizationService";
import GuestService from "@/services/GuestService";
import TableActionMenu from "@/components/ui/TableActionMenu";
import GlobalStatusUpdate from "@/components/ui/GlobalStatusUpdate";
import GlobalDeleteConfirmation from "@/components/ui/GlobalDeleteConfirmation";
import permissions from "@/constant/permissions";
import {
  guestName,
  sectorNames,
  value,
  dateLabel,
  person,
  hasMeal,
  statusOptions,
} from "../guestFields";
// Status cell permission অনুযায়ী editable status অথবা read-only value দেখায়।
function GuestStatusCell({ row, onSuccess }) {
  const { user } = useSelector((state) => state.auth);
  const allowed = new AuthorizationService(user || null).canRender(
    [permissions.guest.approved],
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
        {allowed ? (
          <GlobalStatusUpdate
            details={row}
            label={row.status}
            title="Guest status update"
            recordLabel={guestName(row)}
            options={statusOptions}
            onUpdate={(id, status) =>
              new GuestService().updateStatus(id, status)
            }
            onSuccess={onSuccess}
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
// Row menu, status dialog ও delete confirmation control করে।
function Actions({ row, onSuccess }) {
  const { user } = useSelector((state) => state.auth),
    authorization = new AuthorizationService(user || null);
  const can = (permission) =>
    authorization.canRender([permission], user?.permissions || []);
  const [statusOpen, setStatusOpen] = useState(false),
    [deleteOpen, setDeleteOpen] = useState(false);
  const items = [
    {
      label: "Status",
      icon: "heroicons:arrow-path",
      onClick: () => setStatusOpen(true),
      permission: permissions.guest.approved,
    },
    {
      label: "View",
      icon: "heroicons:eye",
      to: "/guest-details/" + row.id,
      permission: permissions.guest.read,
    },
    {
      label: "Edit",
      icon: "heroicons:pencil-square",
      to: "/guest-edit/" + row.id,
      permission: permissions.guest.update,
    },
    {
      label: "Delete",
      icon: "heroicons:trash",
      danger: true,
      onClick: () => setDeleteOpen(true),
      permission: permissions.guest.delete,
    },
  ].filter((item) => can(item.permission));
  return (
    <>
      <TableActionMenu label={"Actions for " + guestName(row)} items={items} />
      <GlobalStatusUpdate
        details={row}
        label={row.status}
        title="Guest status update"
        recordLabel={guestName(row)}
        options={statusOptions}
        open={statusOpen}
        setOpen={setStatusOpen}
        hideTrigger
        onUpdate={(id, status) => new GuestService().updateStatus(id, status)}
        onSuccess={onSuccess}
      />
      <GlobalDeleteConfirmation
        id={row.id}
        name={guestName(row)}
        title="Delete guest"
        open={deleteOpen}
        setOpen={setDeleteOpen}
        hideTrigger
        onDelete={(id) => new GuestService().delete(id)}
        onSuccess={onSuccess}
      />
    </>
  );
}
// Guest index-এ visit, contact, meals, status এবং actions columns বানায়।
export default function useGuestColumns(refresh) {
  return [
    {
      name: "Guest",
      width: "20%",
      sortable: true,
      selector: guestName,
      cell: (row) => (
        <div className="employee-cell">
          <strong>{guestName(row)}</strong>
          <small>
            {value(row.guestId)} · {value(row.guestType)}
          </small>
        </div>
      ),
    },
    {
      name: "Phone & Sectors",
      width: "18%",
      cell: (row) => (
        <div className="employee-cell">
          <strong>{value(row.guestPhoneNumber)}</strong>
          <small>{sectorNames(row)}</small>
        </div>
      ),
    },
    {
      name: "Visit",
      width: "25%",
      cell: (row) => (
        <div className="employee-cell">
          <strong>{value(row.comeFrom)}</strong>
          <small>Arrives {dateLabel(row.comeDate)}</small>
          <small>Departs {dateLabel(row.goDate)}</small>
        </div>
      ),
    },
    {
      name: "Meal",
      width: "8%",
      cell: (row) => <span>{hasMeal(row) ? "Yes" : "No"}</span>,
    },
    {
      name: "Status / Approval",
      width: "19%",
      cell: (row) => <GuestStatusCell row={row} onSuccess={refresh} />,
    },
    {
      name: "Actions",
      width: "10%",
      cell: (row) => <Actions row={row} onSuccess={refresh} />,
    },
  ];
}
