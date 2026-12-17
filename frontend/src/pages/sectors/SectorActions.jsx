import { useState } from "react";
import { useSelector } from "react-redux";
import AuthorizationService from "@/services/AuthorizationService";
import permissions from "@/constant/permissions";
import TableActionMenu from "@/components/ui/TableActionMenu";
import GlobalStatusUpdate from "@/components/ui/GlobalStatusUpdate";
import GlobalDeleteConfirmation from "@/components/ui/GlobalDeleteConfirmation";
import SectorService from "@/services/SectorService";
import { statuses, name } from "./sectorFields";

/** Uses the shared status dialog with the sector status endpoint. */
export function SectorStatus(props) {
  return (
    <GlobalStatusUpdate
      {...props}
      title="Update sector status"
      options={statuses}
      recordLabel={name}
      onUpdate={(id, status) => new SectorService().updateStatus(id, status)}
    />
  );
}

/** Groups permission-aware row actions and their confirmation dialogs. */
export default function SectorActions({ row, onSuccess }) {
  const { user } = useSelector((state) => state.auth);
  const authorization = new AuthorizationService(user || null);
  const [statusOpen, setStatusOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  // Keep visibility checks aligned with the application's permission map.
  const can = (permissionKey) =>
    authorization.canRender(
      [permissions.sector[permissionKey]],
      user?.permissions || []
    );

  const actions = [
    {
      key: "read",
      label: "View",
      icon: "heroicons:eye",
      to: `/sector-details/${row.id}`,
    },
    {
      key: "update",
      label: "Edit",
      icon: "heroicons:pencil-square",
      to: `/sector-edit/${row.id}`,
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
        <SectorStatus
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
          onDelete={(id) => new SectorService().delete(id)}
          onSuccess={onSuccess}
        />
      )}
    </>
  );
}
