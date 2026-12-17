import React from "react";
import { useSelector } from "react-redux";
import AuthorizationService from "@/services/AuthorizationService";
import permissions from "@/constant/permissions";
import GlobalStatusUpdate from "@/components/ui/GlobalStatusUpdate";
import UserService from "@/services/UserService";

const options = [
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];
const userName = (row) =>
  row?.name || row?.username || `User #${row?.id ?? ""}`;

export default function UserStatus({ row, onSuccess }) {
  const { user } = useSelector((state) => state.auth);
  const canUpdate = new AuthorizationService(user || null).canRender(
    [permissions.user.approved],
    user?.permissions || []
  );
  const active =
    Number(row?.status) === 1 ||
    String(row?.status || "").toLowerCase() === "active";
  const status = active ? "Active" : "Inactive";

  if (!canUpdate) {
    return (
      <span
        className="global-status-trigger user-status-readonly"
        data-status={status.toLowerCase()}
        role="status"
      >
        {status}
      </span>
    );
  }

  return (
    <GlobalStatusUpdate
      title="User status update"
      details={{ ...row, status: status.toLowerCase() }}
      label={status}
      options={options}
      recordLabel={userName}
      onUpdate={(id, nextStatus) =>
        new UserService().updateStatus(id, nextStatus === "active" ? 1 : 0)
      }
      onSuccess={onSuccess}
    />
  );
}
