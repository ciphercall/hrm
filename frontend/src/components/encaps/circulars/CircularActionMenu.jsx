import React, { useState } from "react";
import TableActionMenu from "@/components/ui/TableActionMenu";
import { useSelector } from "react-redux";
import AuthorizationService from "@/services/AuthorizationService";
import CircularService from "@/services/CircularService";
import permissions from "@/constant/permissions";
import UpdateCircularStatus from "./UpdateCircularStatus";
import DeleteCircularDialog from "./DeleteCircularDialog";

const CircularActionMenu = ({ row, onSuccess }) => {
  const { user } = useSelector((state) => state.auth);
  const authorization = new AuthorizationService(user || null);
  const can = (permission) =>
    authorization.canRender([permission], user?.permissions || []);
  const [statusOpen, setStatusOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [details, setDetails] = useState(null);
  const getDetails = async () => {
    setDetails(null);
    try {
      const data = await new CircularService().getOne(row.action);
      setDetails(data);
      return data;
    } catch (error) {
      console.error(error);
      setStatusOpen(false);
      throw error;
    }
  };
  const items = [
    {
      label: "Status",
      icon: "heroicons:adjustments-horizontal",
      permission: permissions.circular.approved,
      onClick: () => setStatusOpen(true),
    },
    {
      label: "View",
      icon: "heroicons:eye",
      permission: permissions.circular.read,
      to: `/circular-details/${row.action}`,
    },
    {
      label: "Edit",
      icon: "heroicons:pencil-square",
      permission: permissions.circular.update,
      to: `/update-circular/${row.action}`,
    },
    {
      label: "Delete",
      icon: "heroicons:trash",
      permission: permissions.circular.delete,
      onClick: () => setDeleteOpen(true),
      danger: true,
    },
  ].filter((item) => can(item.permission));
  if (!items.length) return null;
  return (
    <>
      <TableActionMenu
        label={`Actions for ${row.cName || row.cId || row.id}`}
        items={items}
      />
      {can(permissions.circular.approved) && (
        <UpdateCircularStatus
          open={statusOpen}
          setOpen={setStatusOpen}
          hideTrigger
          details={details}
          label={row.status?.status}
          onOpen={getDetails}
          onSuccess={onSuccess}
        />
      )}
      {can(permissions.circular.delete) && (
        <DeleteCircularDialog
          open={deleteOpen}
          setOpen={setDeleteOpen}
          hideTrigger
          id={row.action}
          name={row.cName || row.cId}
          onSuccess={onSuccess}
        />
      )}
    </>
  );
};
export default CircularActionMenu;
