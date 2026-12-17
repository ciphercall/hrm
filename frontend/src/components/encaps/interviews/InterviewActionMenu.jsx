import { candidateName } from "@/pages/interview/interviewFields";
import React, { useState } from "react";
import { useSelector } from "react-redux";
import AuthorizationService from "@/services/AuthorizationService";
import permissions from "@/constant/permissions";
import TableActionMenu from "@/components/ui/TableActionMenu";
import DeleteInterviewDialog from "./DeleteInterviewDialog";
import UpdateInterviewStatus from "./UpdateInterviewStatus";
export default function InterviewActionMenu({ row, onSuccess }) {
  const { user } = useSelector((state) => state.auth);
  const authorization = new AuthorizationService(user || null);
  const can = (permission) =>
    authorization.canRender([permission], user?.permissions || []);
  const [statusOpen, setStatusOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const name = candidateName(row);
  const items = [
    {
      label: "Status",
      icon: "heroicons:adjustments-horizontal",
      permission: permissions.interview.approved,
      onClick: () => setStatusOpen(true),
    },
    {
      label: "View",
      icon: "heroicons:eye",
      permission: permissions.interview.read,
      to: `/interview-details/${row.id}`,
    },
    {
      label: "Edit",
      icon: "heroicons:pencil-square",
      permission: permissions.interview.update,
      to: `/interview-update/${row.id}`,
    },
    {
      label: "Delete",
      icon: "heroicons:trash",
      permission: permissions.interview.delete,
      danger: true,
      onClick: () => setDeleteOpen(true),
    },
  ].filter((item) => can(item.permission));
  return (
    <>
      <TableActionMenu label={`Actions for ${name}`} items={items} />
      {can(permissions.interview.approved) && (
        <UpdateInterviewStatus
          open={statusOpen}
          setOpen={setStatusOpen}
          hideTrigger
          details={row}
          label={row.status}
          onSuccess={onSuccess}
        />
      )}
      {can(permissions.interview.delete) && (
        <DeleteInterviewDialog
          open={deleteOpen}
          setOpen={setDeleteOpen}
          hideTrigger
          id={row.id}
          name={name}
          onSuccess={onSuccess}
        />
      )}
    </>
  );
}
