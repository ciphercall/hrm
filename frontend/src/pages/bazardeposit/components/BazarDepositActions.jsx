import React, { useState } from "react";
import { useSelector } from "react-redux";
import AuthorizationService from "@/services/AuthorizationService";
import TableActionMenu from "@/components/ui/TableActionMenu";
import GlobalDeleteConfirmation from "@/components/ui/GlobalDeleteConfirmation";
import permissions from "@/constant/permissions";
import BazarDepositService from "@/services/BazarDepositService";

export default function BazarDepositActions({ row, refresh, onEdit }) {
  const { user } = useSelector((state) => state.auth);
  const auth = new AuthorizationService(user || null);
  const can = (key) =>
    auth.canRender([permissions.bazarDeposit[key]], user?.permissions || []);
  const [remove, setRemove] = useState(false);
  const items = [
    {
      key: "read",
      label: "View",
      icon: "heroicons:eye",
      to: "/bazardeposit-details/" + row.id,
    },
    {
      key: "update",
      label: "Edit",
      icon: "heroicons:pencil-square",
      onClick: () => onEdit(row),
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
        label={`Actions for deposit #${row.bazarDepositId || row.id}`}
        items={items}
      />
      {can("delete") && (
        <GlobalDeleteConfirmation
          id={row.id}
          name={row.bazarDepositId || `Deposit #${row.id}`}
          hideTrigger
          open={remove}
          setOpen={setRemove}
          onDelete={(id) => new BazarDepositService().delete(id)}
          onSuccess={refresh}
        />
      )}
    </>
  );
}
