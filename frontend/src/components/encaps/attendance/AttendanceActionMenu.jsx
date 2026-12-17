import { recordLabel } from "@/pages/attendance/attendanceFields";
import React, { useState } from "react";
import { useSelector } from "react-redux";
import AuthorizationService from "@/services/AuthorizationService";
import permissions from "@/constant/permissions";
import TableActionMenu from "@/components/ui/TableActionMenu";
import DeleteAttendanceDialog from "./DeleteAttendanceDialog";
import UpdateAttendanceStatusModal from "./UpdateAttendanceStatusModal";
export default function AttendanceActionMenu({ row, onSuccess }) {
  const { user } = useSelector((state) => state.auth);
  const authorization = new AuthorizationService(user || null);
  const can = (permission) =>
    authorization.canRender([permission], user?.permissions || []);
  const [statusOpen, setStatusOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const name = recordLabel(row);
  const items = [
    {
      label: "Status",
      icon: "heroicons:adjustments-horizontal",
      permission: permissions.attendance.approved,
      onClick: () => setStatusOpen(true),
    },
    {
      label: "View",
      icon: "heroicons:eye",
      permission: permissions.attendance.read,
      to: `/attendance/${row.id}/details`,
    },
    {
      label: "Edit",
      icon: "heroicons:pencil-square",
      permission: permissions.attendance.update,
      to: `/attendance/${row.id}/update`,
    },
    {
      label: "Delete",
      icon: "heroicons:trash",
      permission: permissions.attendance.delete,
      danger: true,
      onClick: () => setDeleteOpen(true),
    },
  ].filter((item) => can(item.permission));
  return (
    <>
      <TableActionMenu label={`Actions for ${name}`} items={items} />
      {can(permissions.attendance.approved) && (
        <UpdateAttendanceStatusModal
          open={statusOpen}
          setOpen={setStatusOpen}
          hideTrigger
          details={row}
          label={row.status}
          onSuccess={onSuccess}
        />
      )}
      {can(permissions.attendance.delete) && (
        <DeleteAttendanceDialog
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
