import { useState } from "react";
import { useSelector } from "react-redux";
import AuthorizationService from "@/services/AuthorizationService";
import permissions from "@/constant/permissions";
import TableActionMenu from "@/components/ui/TableActionMenu";
import GlobalStatusUpdate from "@/components/ui/GlobalStatusUpdate";
import GlobalDeleteConfirmation from "@/components/ui/GlobalDeleteConfirmation";
import NewLeavePolicyService from "@/services/NewLeavePolicyService";
import { statuses, policyLabel } from "./policyFields";
export function PolicyStatus(props) {
  return (
    <GlobalStatusUpdate
      {...props}
      title="Leave policy status update"
      options={statuses}
      recordLabel={policyLabel}
      onUpdate={(id, status) =>
        new NewLeavePolicyService().updateStatus(id, status)
      }
    />
  );
}
export default function PolicyActions({ row, onSuccess }) {
  const { user } = useSelector((state) => state.auth),
    auth = new AuthorizationService(user || null),
    can = (key) =>
      auth.canRender(
        [permissions.newLeavePolicy[key]],
        user?.permissions || []
      ),
    [status, setStatus] = useState(false),
    [remove, setRemove] = useState(false);
  const items = [
    {
      key: "read",
      label: "View",
      icon: "heroicons:eye",
      to: `/new-lvp-details/${row.id}`,
    },
    {
      key: "update",
      label: "Edit",
      icon: "heroicons:pencil-square",
      to: `/new-lvp-create?id=${row.id}`,
    },
    {
      key: "approved",
      label: "Status",
      icon: "heroicons:adjustments-horizontal",
      onClick: () => setStatus(true),
    },
    {
      key: "delete",
      label: "Delete",
      icon: "heroicons:trash",
      danger: true,
      onClick: () => setRemove(true),
    },
  ].filter((item) => can(item.key));
  return (
    <>
      <TableActionMenu
        label={`Actions for ${policyLabel(row)}`}
        items={items}
      />
      {can("approved") && (
        <PolicyStatus
          open={status}
          setOpen={setStatus}
          hideTrigger
          details={row}
          onSuccess={onSuccess}
        />
      )}
      {can("delete") && (
        <GlobalDeleteConfirmation
          open={remove}
          setOpen={setRemove}
          hideTrigger
          id={row.id}
          name={policyLabel(row)}
          title="Delete leave policy"
          onDelete={(id) => new NewLeavePolicyService().delete(id)}
          onSuccess={onSuccess}
        />
      )}
    </>
  );
}
