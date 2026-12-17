import React, { useState } from "react";
import { useSelector } from "react-redux";
import AuthorizationService from "@/services/AuthorizationService";
import ContractualWorkerService from "@/services/ContractualWorkerService";
import permissions from "@/constant/permissions";
import TableActionMenu from "@/components/ui/TableActionMenu";
import GlobalStatusUpdate from "@/components/ui/GlobalStatusUpdate";
import GlobalDeleteConfirmation from "@/components/ui/GlobalDeleteConfirmation";

const statusOptions = ["Active", "Inactive", "Declined", "Pending"].map(
  (label) => ({ label, value: label.toLowerCase() })
);

export default function WorkerActionMenu({ row, onSuccess }) {
  const { user } = useSelector((state) => state.auth);
  const authorization = new AuthorizationService(user || null);
  const can = (permission) =>
    authorization.canRender([permission], user?.permissions || []);
  const [statusOpen, setStatusOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const name = row.name || row.conWorkerId || `Worker #${row.id}`;
  const items = [
    {
      label: "Status",
      icon: "heroicons:adjustments-horizontal",
      permission: permissions.contractualWorker.approved,
      onClick: () => setStatusOpen(true),
    },
    {
      label: "View",
      icon: "heroicons:eye",
      permission: permissions.contractualWorker.read,
      to: `/contract-worker-details/${row.id}`,
    },
    {
      label: "Edit",
      icon: "heroicons:pencil-square",
      permission: permissions.contractualWorker.update,
      to: `/contract-worker-edit/${row.id}`,
    },
    {
      label: "Delete",
      icon: "heroicons:trash",
      permission: permissions.contractualWorker.delete,
      danger: true,
      onClick: () => setDeleteOpen(true),
    },
  ].filter((item) => can(item.permission));

  return (
    <>
      <TableActionMenu label={`Actions for ${name}`} items={items} />
      {can(permissions.contractualWorker.approved) && (
        <GlobalStatusUpdate
          open={statusOpen}
          setOpen={setStatusOpen}
          hideTrigger
          details={row}
          label={row.status}
          title="Contractual worker status update"
          options={statusOptions}
          onUpdate={(id, status) =>
            new ContractualWorkerService().updateStatus(id, status)
          }
          onSuccess={onSuccess}
          recordLabel={(record) => record.name || record.conWorkerId}
        />
      )}
      {can(permissions.contractualWorker.delete) && (
        <GlobalDeleteConfirmation
          open={deleteOpen}
          setOpen={setDeleteOpen}
          hideTrigger
          id={row.id}
          name={name}
          title="Delete contractual worker"
          onDelete={(id) => new ContractualWorkerService().delete(id)}
          onSuccess={onSuccess}
        />
      )}
    </>
  );
}
