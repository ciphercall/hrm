import React, { useState } from "react";
import { useSelector } from "react-redux";
import AuthorizationService from "@/services/AuthorizationService";
import permissions from "@/constant/permissions";
import TableActionMenu from "@/components/ui/TableActionMenu";
import GlobalDeleteConfirmation from "@/components/ui/GlobalDeleteConfirmation";
import GlobalStatusUpdate from "@/components/ui/GlobalStatusUpdate";
import BonusService from "@/services/BonusService";
import {
  employeeName,
  sectorName,
  sectorId,
  groupKey,
  groupLink,
  statuses,
} from "./bonusReportFields";
export function BonusGroupStatus({ row, onSuccess, ...props }) {
  if (String(row.status).toLowerCase() === "approved")
    return (
      <span
        className="bonus-report-status"
        data-status="approved"
        title="Approved groups are locked"
      >
        Approved
      </span>
    );
  return (
    <GlobalStatusUpdate
      {...props}
      details={{ ...row, id: groupKey(row) }}
      title="Bonus group status update"
      recordLabel={`${sectorName(row)} · ${row.bonus_date} · all employees`}
      options={statuses}
      onUpdate={(_, status) => {
        if (String(row.status).toLowerCase() === "approved")
          throw Error("Already approved");
        return new BonusService().updateBonusStatus(
          status,
          row.bonus_date,
          sectorId(row)
        );
      }}
      onSuccess={onSuccess}
    />
  );
}
export default function BonusReportActions({
  row,
  summary,
  onSuccess,
  onView,
}) {
  const { user } = useSelector((state) => state.auth),
    auth = new AuthorizationService(user || null),
    can = (key) =>
      auth.canRender([permissions.bonus[key]], user?.permissions || []),
    [remove, setRemove] = useState(false),
    [status, setStatus] = useState(false);
  const items = [
    ...(can("read")
      ? [
          summary
            ? { label: "View", icon: "heroicons:eye", to: groupLink(row) }
            : {
                label: "View",
                icon: "heroicons:eye",
                onClick: () => onView(row),
              },
        ]
      : []),
    ...(summary &&
    can("approved") &&
    String(row.status).toLowerCase() !== "approved"
      ? [
          {
            label: "Status",
            icon: "heroicons:adjustments-horizontal",
            onClick: () => setStatus(true),
          },
        ]
      : []),
    ...(can(summary ? "deleteSum" : "delete")
      ? [
          {
            label: "Delete",
            icon: "heroicons:trash",
            danger: true,
            onClick: () => setRemove(true),
          },
        ]
      : []),
  ];
  return (
    <>
      <TableActionMenu
        label={`Actions for ${summary ? sectorName(row) : employeeName(row)}`}
        items={items}
      />
      {summary && can("approved") && status && (
        <BonusGroupStatus
          row={row}
          open={status}
          setOpen={setStatus}
          hideTrigger
          onSuccess={onSuccess}
        />
      )}
      {can(summary ? "deleteSum" : "delete") && (
        <GlobalDeleteConfirmation
          open={remove}
          setOpen={setRemove}
          hideTrigger
          id={summary ? groupKey(row) : row.id}
          name={
            summary
              ? `${sectorName(row)} · ${row.bonus_date} · all employee bonuses`
              : employeeName(row)
          }
          title={summary ? "Delete bonus group" : "Delete employee bonus"}
          onDelete={(id) =>
            summary
              ? new BonusService().deleteBonusSum(row.bonus_date, sectorId(row))
              : new BonusService().delete(id)
          }
          onSuccess={onSuccess}
        />
      )}
    </>
  );
}
