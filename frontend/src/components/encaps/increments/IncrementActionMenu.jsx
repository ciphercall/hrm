import { incrementName } from "@/pages/increment/incrementFields";
import React, { useState } from "react";
import { useSelector } from "react-redux";
import AuthorizationService from "@/services/AuthorizationService";
import permissions from "@/constant/permissions";
import TableActionMenu from "@/components/ui/TableActionMenu";
import DeleteIncrementDialog from "./DeleteIncrementDialog";
import UpdateIncrementStatus from "./UpdateIncrementStatus";
export default function IncrementActionMenu({ row, onSuccess }) {
  const { user } = useSelector((state) => state.auth);
  const authorization = new AuthorizationService(user || null);
  const can = (permission) =>
    authorization.canRender([permission], user?.permissions || []);
  const [statusOpen, setStatusOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const name = incrementName(row);
  const items = [
    {
      label: "Status",
      icon: "heroicons:adjustments-horizontal",
      permission: permissions.increment.approved,
      onClick: () => setStatusOpen(true),
    },
    {
      label: "View",
      icon: "heroicons:eye",
      permission: permissions.increment.read,
      to: `/increment-details/${row.id}`,
    },
    {
      label: "Edit",
      icon: "heroicons:pencil-square",
      permission: permissions.increment.update,
      to: `/increment-edit/${row.id}`,
    },
    {
      label: "Delete",
      icon: "heroicons:trash",
      permission: permissions.increment.delete,
      danger: true,
      onClick: () => setDeleteOpen(true),
    },
  ].filter((item) => can(item.permission));
  return (
    <>
      <TableActionMenu label={`Actions for ${name}`} items={items} />
      {can(permissions.increment.approved) && (
        <UpdateIncrementStatus
          open={statusOpen}
          setOpen={setStatusOpen}
          hideTrigger
          details={row}
          label={row.status}
          onSuccess={onSuccess}
        />
      )}
      {can(permissions.increment.delete) && (
        <DeleteIncrementDialog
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
