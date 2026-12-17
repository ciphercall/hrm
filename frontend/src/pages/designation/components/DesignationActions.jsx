import { useSelector } from "react-redux";
import { useState } from "react";
import TableActionMenu from "@/components/ui/TableActionMenu";
import GlobalStatusUpdate from "@/components/ui/GlobalStatusUpdate";
import GlobalDeleteConfirmation from "@/components/ui/GlobalDeleteConfirmation";
import Renderer from "@/components/ui/authorization/Renderer";
import AuthorizationService from "@/services/AuthorizationService";
import DesignationService from "@/services/DesignationService";
import permissions from "@/constant/permissions";
import { statuses, designationName } from "../designationConfig";

// প্রতিটি designation row-এর permission অনুযায়ী actions ও confirmation চালায়।
/** Groups permission-aware actions and confirmation dialogs for one designation. */
function DesignationActions({ row, onSuccess }) {
  const { user } = useSelector((state) => state.auth);
  const authorization = new AuthorizationService(user || null);
  const [statusOpen, setStatusOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  // Check the action-specific permission before exposing any menu item or dialog.
  const can = (key) =>
    authorization.canRender(
      [permissions.designation[key]],
      user?.permissions || []
    );

  const actions = [
    {
      key: "read",
      label: "View",
      icon: "heroicons:eye",
      to: `/designation-details/${row.id}`,
    },
    {
      key: "update",
      label: "Edit",
      icon: "heroicons:pencil-square",
      to: `/designation-edit/${row.id}`,
    },
    {
      key: "approved",
      label: "Update status",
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
      <TableActionMenu
        label={`Actions for ${designationName(row)}`}
        items={actions}
      />
      {can("approved") && (
        <GlobalStatusUpdate
          details={row}
          options={statuses}
          title="Update designation status"
          recordLabel={designationName(row)}
          onUpdate={(id, status) =>
            new DesignationService().updateStatus(id, status)
          }
          onSuccess={onSuccess}
          open={statusOpen}
          setOpen={setStatusOpen}
          hideTrigger
        />
      )}
      {can("delete") && (
        <GlobalDeleteConfirmation
          open={deleteOpen}
          setOpen={setDeleteOpen}
          hideTrigger
          id={row.id}
          name={designationName(row)}
          onDelete={(id) => new DesignationService().delete(id)}
          onSuccess={onSuccess}
        />
      )}
    </>
  );
}

export default DesignationActions;
