import { useState } from "react";
import { useSelector } from "react-redux";
import AuthorizationService from "@/services/AuthorizationService";
import permissions from "@/constant/permissions";
import TableActionMenu from "@/components/ui/TableActionMenu";
import GlobalStatusUpdate from "@/components/ui/GlobalStatusUpdate";
import GlobalDeleteConfirmation from "@/components/ui/GlobalDeleteConfirmation";
import NewLeaveAdjustmentService from "@/services/NewLeaveAdjustmentService";
import { statuses, employeeName } from "./adjustmentFields";
export function AdjustmentStatus(props) {
  return (
    <GlobalStatusUpdate
      {...props}
      title="Leave adjustment status update"
      options={statuses}
      recordLabel={employeeName}
      onUpdate={(id, status) =>
        new NewLeaveAdjustmentService().updateStatus(id, status)
      }
    />
  );
}
export default function AdjustmentActions({ row, onSuccess }) {
  const { user } = useSelector((state) => state.auth),
    auth = new AuthorizationService(user || null),
    can = (key) =>
      auth.canRender(
        [permissions.newLeaveAdjustment[key]],
        user?.permissions || []
      ),
    [status, setStatus] = useState(false),
    [remove, setRemove] = useState(false);
  const items = [
    {
      key: "read",
      label: "View",
      icon: "heroicons:eye",
      to: `/new-leave-adjustment-details/${row.id}`,
    },
    {
      key: "update",
      label: "Edit",
      icon: "heroicons:pencil-square",
      to: `/new-leave-adjustment-edit/${row.id}`,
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
        label={`Actions for ${employeeName(row)}`}
        items={items}
      />
      {can("approved") && (
        <AdjustmentStatus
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
          name={employeeName(row)}
          title="Delete leave adjustment"
          onDelete={(id) => new NewLeaveAdjustmentService().delete(id)}
          onSuccess={onSuccess}
        />
      )}
    </>
  );
}
