import { useState } from "react";
import { useSelector } from "react-redux";
import AuthorizationService from "@/services/AuthorizationService";
import permissions from "@/constant/permissions";
import TableActionMenu from "@/components/ui/TableActionMenu";
import GlobalStatusUpdate from "@/components/ui/GlobalStatusUpdate";
import GlobalDeleteConfirmation from "@/components/ui/GlobalDeleteConfirmation";
import LeaveTypeService from "@/services/LeaveTypeService";
import { statuses, name } from "./leaveTypeFields";
export function LeaveTypeStatus(props) {
  return (
    <GlobalStatusUpdate
      {...props}
      title="Leave type status update"
      options={statuses}
      recordLabel={name}
      onUpdate={(id, status) => new LeaveTypeService().updateStatus(id, status)}
    />
  );
}
export default function LeaveTypeActions({ row, onSuccess }) {
  const { user } = useSelector((state) => state.auth),
    auth = new AuthorizationService(user || null),
    can = (key) =>
      auth.canRender([permissions.leaveType[key]], user?.permissions || []),
    [status, setStatus] = useState(false),
    [remove, setRemove] = useState(false);
  const items = [
    {
      key: "read",
      label: "View",
      icon: "heroicons:eye",
      to: `/leave-type-details/${row.id}`,
    },
    {
      key: "update",
      label: "Edit",
      icon: "heroicons:pencil-square",
      to: `/leave-type-edit/${row.id}`,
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
      <TableActionMenu label={`Actions for ${name(row)}`} items={items} />
      {can("approved") && (
        <LeaveTypeStatus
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
          name={name(row)}
          title="Delete leave type"
          onDelete={(id) => new LeaveTypeService().delete(id)}
          onSuccess={onSuccess}
        />
      )}
    </>
  );
}
