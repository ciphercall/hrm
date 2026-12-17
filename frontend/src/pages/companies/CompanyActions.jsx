import { useState } from "react";
import { useSelector } from "react-redux";
import AuthorizationService from "@/services/AuthorizationService";
import permissions from "@/constant/permissions";
import TableActionMenu from "@/components/ui/TableActionMenu";
import GlobalStatusUpdate from "@/components/ui/GlobalStatusUpdate";
import GlobalDeleteConfirmation from "@/components/ui/GlobalDeleteConfirmation";
import CompanyService from "@/services/CompanyService";
import { statuses, name } from "./companyFields";

/** Reuses the shared status dialog and existing company status endpoint. */
export function CompanyStatus(props) {
  return (
    <GlobalStatusUpdate
      {...props}
      title="Update company status"
      options={statuses}
      recordLabel={name}
      onUpdate={(id, status) => new CompanyService().updateStatus(id, status)}
    />
  );
}

/** Keeps row actions and their dialogs in one focused, reusable table component. */
export default function CompanyActions({ row, onSuccess }) {
  const { user } = useSelector((state) => state.auth);
  const authorization = new AuthorizationService(user || null);
  const [statusOpen, setStatusOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  // Resolve each action from the same permission map used by the rest of the app.
  const can = (permissionKey) =>
    authorization.canRender(
      [permissions.company[permissionKey]],
      user?.permissions || []
    );

  const actions = [
    {
      key: "read",
      label: "View",
      icon: "heroicons:eye",
      to: `/company-details/${row.id}`,
    },
    {
      key: "update",
      label: "Edit",
      icon: "heroicons:pencil-square",
      to: `/company-edit/${row.id}`,
    },
    {
      key: "approved",
      label: "Status",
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
  ].filter((action) => can(action.key));

  return (
    <>
      <TableActionMenu label={`Actions for ${name(row)}`} items={actions} />
      {can("approved") && (
        <CompanyStatus
          details={row}
          open={statusOpen}
          setOpen={setStatusOpen}
          hideTrigger
          onSuccess={onSuccess}
        />
      )}
      {can("delete") && (
        <GlobalDeleteConfirmation
          open={deleteOpen}
          setOpen={setDeleteOpen}
          hideTrigger
          id={row.id}
          name={name(row)}
          onDelete={(id) => new CompanyService().delete(id)}
          onSuccess={onSuccess}
        />
      )}
    </>
  );
}
