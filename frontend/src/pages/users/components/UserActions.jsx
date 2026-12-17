import { useState } from "react";
import { useSelector } from "react-redux";
import TableActionMenu from "@/components/ui/TableActionMenu";
import GlobalDeleteConfirmation from "@/components/ui/GlobalDeleteConfirmation";
import AuthorizationService from "@/services/AuthorizationService";
import permissions from "@/constant/permissions";
import UserService from "@/services/UserService";
import { nameOf } from "../usersTableConfig";
import UserCredentialsModal from "./UserCredentialsModal";

// বর্তমান user-এর permission অনুযায়ী user-এর view, edit ও delete menu দেখায়।
function UserActions({ row, onSuccess }) {
  const { user } = useSelector((state) => state.auth);
  const authorization = new AuthorizationService(user || null);
  const can = (permission) =>
    authorization.canRender([permission], user?.permissions || []);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [credentialsOpen, setCredentialsOpen] = useState(false);
  const items = [
    {
      label: "View details",
      icon: "heroicons:eye",
      permission: permissions.user.read,
      to: `/user-details/${row.id}`,
    },
    {
      label: "Credentials & QR",
      icon: "heroicons:qr-code",
      permission: permissions.user.create,
      onClick: () => setCredentialsOpen(true),
    },
    {
      label: "Edit user",
      icon: "heroicons:pencil-square",
      permission: permissions.user.update,
      to: `/update-user/${row.id}`,
    },
    {
      label: "Delete user",
      icon: "heroicons:trash",
      permission: permissions.user.delete,
      danger: true,
      onClick: () => setDeleteOpen(true),
    },
  ].filter((item) => can(item.permission));
  return (
    <>
      <TableActionMenu label={`Actions for ${nameOf(row)}`} items={items} />
      <UserCredentialsModal
        userId={row.id}
        open={credentialsOpen}
        onClose={() => setCredentialsOpen(false)}
      />
      {can(permissions.user.delete) && (
        <GlobalDeleteConfirmation
          open={deleteOpen}
          setOpen={setDeleteOpen}
          hideTrigger
          id={row.id}
          name={nameOf(row)}
          onDelete={(id) => new UserService().delete(id)}
          onSuccess={onSuccess}
        />
      )}
    </>
  );
}

export default UserActions;
