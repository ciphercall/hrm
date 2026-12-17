import { useState } from "react";
import { useSelector } from "react-redux";
import Renderer from "@/components/ui/authorization/Renderer";
import TableActionMenu from "@/components/ui/TableActionMenu";
import GlobalStatusUpdate from "@/components/ui/GlobalStatusUpdate";
import GlobalDeleteConfirmation from "@/components/ui/GlobalDeleteConfirmation";
import AuthorizationService from "@/services/AuthorizationService";
import HrSettingService from "@/services/HrSettingService";
import permissions from "@/constant/permissions";
import { statuses, settingName } from "../hrSettingConfig";

// Record-এর অনুমতি অনুযায়ী status change, delete এবং action menu পরিচালনা করে।
/** Opens row-specific view/edit/status/delete actions under permission checks. */
function HrSettingActions({ row, onSuccess }) {
  const { user } = useSelector((state) => state.auth);
  const authorization = new AuthorizationService(user || null);
  const can = (key) =>
    authorization.canRender(
      [permissions.hrSetting[key]],
      user?.permissions || []
    );
  const [statusOpen, setStatusOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const items = [
    {
      key: "read",
      label: "View",
      icon: "heroicons:eye",
      to: `/hrsetting-details/${row.id}`,
    },
    {
      key: "update",
      label: "Edit",
      icon: "heroicons:pencil-square",
      to: `/hrsetting-edit/${row.id}`,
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
  ].filter((item) => can(item.key));

  return (
    <>
      <TableActionMenu
        label={`Actions for HR setting ${row.id}`}
        items={items}
      />
      {can("approved") && (
        <GlobalStatusUpdate
          details={row}
          options={statuses}
          title="Update HR setting status"
          recordLabel={settingName(row)}
          onUpdate={(id, value) =>
            new HrSettingService().updateStatus(id, value)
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
          name={settingName(row)}
          onDelete={(id) => new HrSettingService().delete(id)}
          onSuccess={onSuccess}
        />
      )}
    </>
  );
}

export default HrSettingActions;
