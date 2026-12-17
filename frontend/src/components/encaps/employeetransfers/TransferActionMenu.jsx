import { employeeName } from "@/pages/employee-transfer/transferFields";
import React, { useState } from "react";
import { useSelector } from "react-redux";
import AuthorizationService from "@/services/AuthorizationService";
import permissions from "@/constant/permissions";
import TableActionMenu from "@/components/ui/TableActionMenu";
import DeleteEmployeeTransferDialog from "./DeleteEmployeeTransferDialog";
import UpdateEmployeeTransferStatus from "./UpdateEmployeeTransferStatus";
export default function TransferActionMenu({ row, onSuccess }) {
  const { user } = useSelector((state) => state.auth);
  const authorization = new AuthorizationService(user || null);
  const can = (permission) =>
    authorization.canRender([permission], user?.permissions || []);
  const [statusOpen, setStatusOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const name = employeeName(row);
  const items = [
    {
      label: "Status",
      icon: "heroicons:adjustments-horizontal",
      permission: permissions.employeeTransfer.approved,
      onClick: () => setStatusOpen(true),
    },
    {
      label: "View",
      icon: "heroicons:eye",
      permission: permissions.employeeTransfer.read,
      to: `/employee-transfer-details/${row.id}`,
    },
    {
      label: "Edit",
      icon: "heroicons:pencil-square",
      permission: permissions.employeeTransfer.update,
      to: `/employee-transfer-edit/${row.id}`,
    },
    {
      label: "Delete",
      icon: "heroicons:trash",
      permission: permissions.employeeTransfer.delete,
      danger: true,
      onClick: () => setDeleteOpen(true),
    },
  ].filter((item) => can(item.permission));
  return (
    <>
      <TableActionMenu label={`Actions for ${name}`} items={items} />
      {can(permissions.employeeTransfer.approved) && (
        <UpdateEmployeeTransferStatus
          open={statusOpen}
          setOpen={setStatusOpen}
          hideTrigger
          details={row}
          label={row.status}
          onSuccess={onSuccess}
        />
      )}
      {can(permissions.employeeTransfer.delete) && (
        <DeleteEmployeeTransferDialog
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
