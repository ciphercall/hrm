import { holidayName } from "@/pages/holiday/holidayFields";
import React, { useState } from "react";
import { useSelector } from "react-redux";
import AuthorizationService from "@/services/AuthorizationService";
import permissions from "@/constant/permissions";
import TableActionMenu from "@/components/ui/TableActionMenu";
import DeleteHolidayDialog from "./DeleteHolidayDialog";
import UpdateHolidayStatus from "./UpdateHolidayStatus";
export default function HolidayActionMenu({ row, onSuccess }) {
  const { user } = useSelector((state) => state.auth);
  const authorization = new AuthorizationService(user || null);
  const can = (permission) =>
    authorization.canRender([permission], user?.permissions || []);
  const [statusOpen, setStatusOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const name = holidayName(row);
  const items = [
    {
      label: "Status",
      icon: "heroicons:adjustments-horizontal",
      permission: permissions.holiday.approved,
      onClick: () => setStatusOpen(true),
    },
    {
      label: "View",
      icon: "heroicons:eye",
      permission: permissions.holiday.read,
      to: `/holiday-details/${row.id}`,
    },
    {
      label: "Edit",
      icon: "heroicons:pencil-square",
      permission: permissions.holiday.update,
      to: `/holiday-edit/${row.id}`,
    },
    {
      label: "Delete",
      icon: "heroicons:trash",
      permission: permissions.holiday.delete,
      danger: true,
      onClick: () => setDeleteOpen(true),
    },
  ].filter((item) => can(item.permission));
  return (
    <>
      <TableActionMenu label={`Actions for ${name}`} items={items} />
      {can(permissions.holiday.approved) && (
        <UpdateHolidayStatus
          open={statusOpen}
          setOpen={setStatusOpen}
          hideTrigger
          details={row}
          label={row.status}
          onSuccess={onSuccess}
        />
      )}
      {can(permissions.holiday.delete) && (
        <DeleteHolidayDialog
          open={deleteOpen}
          setOpen={setDeleteOpen}
          hideTrigger
          id={row.id}
          name={name}
          onSuccess={onSuccess}
        />
      )}
    </>
  );
}
