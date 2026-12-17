import { employeeName } from "@/pages/employee-facility/facilityFields";
import React, { useState } from "react";
import { useSelector } from "react-redux";
import AuthorizationService from "@/services/AuthorizationService";
import permissions from "@/constant/permissions";
import TableActionMenu from "@/components/ui/TableActionMenu";
import DeleteEmployeeFacilityDialog from "./DeleteEmployeeFacilityDialog";
import UpdateEmployeeFacilityStatus from "./UpdateEmployeeFacilityStatus";
export default function FacilityActionMenu({ row, onSuccess }) {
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
      permission: permissions.employeeFacility.approved,
      onClick: () => setStatusOpen(true),
    },
    {
      label: "View",
      icon: "heroicons:eye",
      permission: permissions.employeeFacility.read,
      to: `/employee-facility-details/${row.id}`,
    },
    {
      label: "Edit",
      icon: "heroicons:pencil-square",
      permission: permissions.employeeFacility.update,
      to: `/update-employee-facility/${row.id}`,
    },
    {
      label: "Delete",
      icon: "heroicons:trash",
      permission: permissions.employeeFacility.delete,
      danger: true,
      onClick: () => setDeleteOpen(true),
    },
  ].filter((item) => can(item.permission));
  return (
    <>
      <TableActionMenu label={`Actions for ${name}`} items={items} />
      {can(permissions.employeeFacility.approved) && (
        <UpdateEmployeeFacilityStatus
          open={statusOpen}
          setOpen={setStatusOpen}
          hideTrigger
          details={row}
          label={row.status}
          onSuccess={onSuccess}
        />
      )}
      {can(permissions.employeeFacility.delete) && (
        <DeleteEmployeeFacilityDialog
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
