import React, { useState } from "react";
import { useSelector } from "react-redux";
import AuthorizationService from "@/services/AuthorizationService";
import TableActionMenu from "@/components/ui/TableActionMenu";
import GlobalDeleteConfirmation from "@/components/ui/GlobalDeleteConfirmation";
import permissions from "@/constant/permissions";
import BazarItemService from "@/services/BazarItemService";

// Item row-এর permission-aware view/edit/delete actions পরিচালনা করে।
export default function BazarItemActions({ row, refresh, onEdit }) {
  const { user } = useSelector((state) => state.auth),
    auth = new AuthorizationService(user || null),
    can = (key) =>
      auth.canRender([permissions.bazarItem[key]], user?.permissions || []),
    [open, setOpen] = useState(false);
  const items = [
    {
      key: "read",
      label: "View",
      icon: "heroicons:eye",
      to: "/bazaritem-details/" + row.id,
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
      onClick: () => setOpen(true),
    },
  ].filter((item) => can(item.key));
  return (
    <>
      <TableActionMenu label={"Actions for " + row.itemName} items={items} />
      {can("delete") && (
        <GlobalDeleteConfirmation
          id={row.id}
          name={row.itemName}
          hideTrigger
          open={open}
          setOpen={setOpen}
          onDelete={(id) => new BazarItemService().delete(id)}
          onSuccess={refresh}
        />
      )}
    </>
  );
}
