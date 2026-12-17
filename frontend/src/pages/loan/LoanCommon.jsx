import React, { useState } from "react";
import dayjs from "dayjs";
import { useSelector } from "react-redux";
import AuthorizationService from "@/services/AuthorizationService";
import permissions from "@/constant/permissions";
import LoanService from "@/services/LoanService";
import TableActionMenu from "@/components/ui/TableActionMenu";
import GlobalStatusUpdate from "@/components/ui/GlobalStatusUpdate";
import GlobalDeleteConfirmation from "@/components/ui/GlobalDeleteConfirmation";
import createAppAlert from "@/components/ui/createAppAlert";
import { statuses } from "./loanFields";

/** Shows the shared loan status editor only to users allowed to approve loans. */
export function LoanStatus({ details, ...props }) {
  const { user } = useSelector((state) => state.auth);
  const canUpdateStatus = new AuthorizationService(user || null).canRender(
    [permissions.loan.approved],
    user?.permissions || []
  );

  if (!canUpdateStatus) {
    return (
      <span
        className="global-status-trigger contract-status"
        data-status={String(details.status).toLowerCase()}
      >
        {details.status}
      </span>
    );
  }

  return (
    <GlobalStatusUpdate
      {...props}
      details={details}
      options={statuses}
      title="Update loan status"
      recordLabel={(row) => row.loanId || `Loan #${row.id}`}
      onUpdate={async (id, status) => {
        // Ask for an approval date before persisting the requested status.
        const result = await createAppAlert().fire({
          title: "Loan approval date",
          input: "text",
          inputValue: details.loanApproveDate || dayjs().format("YYYY-MM-DD"),
          inputAttributes: { type: "date" },
          showCancelButton: true,
          confirmButtonText: "Save status",
          inputValidator: (value) =>
            !value || !dayjs(value).isValid()
              ? "Choose a valid approval date."
              : undefined,
        });

        // Treat cancellation as an aborted update so the status does not change.
        if (!result.isConfirmed) throw Error("Status update cancelled.");

        const body = new FormData();
        body.append("status", status);
        body.append("loanApproveDate", result.value);
        return new LoanService().updateStatus(id, body);
      }}
    />
  );
}

/** Collects permission-aware view, edit, status, and delete actions for a loan row. */
export function LoanActions({ row, onSuccess }) {
  const { user } = useSelector((state) => state.auth);
  const authorization = new AuthorizationService(user || null);
  const [statusOpen, setStatusOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  // Keep menu visibility consistent with the configured loan permissions.
  const can = (key) =>
    authorization.canRender([permissions.loan[key]], user?.permissions || []);

  const actions = [
    {
      key: "read",
      label: "View",
      to: `/loan-details/${row.id}`,
      icon: "heroicons:eye",
    },
    {
      key: "update",
      label: "Edit",
      to: `/loan-update/${row.id}`,
      icon: "heroicons:pencil-square",
    },
    {
      key: "approved",
      label: "Status",
      onClick: () => setStatusOpen(true),
      icon: "heroicons:adjustments-horizontal",
    },
    {
      key: "delete",
      label: "Delete",
      onClick: () => setDeleteOpen(true),
      danger: true,
      icon: "heroicons:trash",
    },
  ].filter((action) => can(action.key));

  return (
    <>
      <TableActionMenu
        label={`Actions for ${row.loanId || row.id}`}
        items={actions}
      />
      {can("approved") && (
        <LoanStatus
          details={row}
          open={statusOpen}
          setOpen={setStatusOpen}
          hideTrigger
          onSuccess={onSuccess}
        />
      )}
      <GlobalDeleteConfirmation
        id={row.id}
        name={row.loanId || `Loan #${row.id}`}
        open={deleteOpen}
        setOpen={setDeleteOpen}
        hideTrigger
        onDelete={(id) => new LoanService().delete(id)}
        onSuccess={onSuccess}
      />
    </>
  );
}
