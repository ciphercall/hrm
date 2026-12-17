import React, { useState } from "react";
import { useSelector } from "react-redux";
import AuthorizationService from "@/services/AuthorizationService";
import BankListService from "@/services/BankListService";
import TableActionMenu from "@/components/ui/TableActionMenu";
import GlobalStatusUpdate from "@/components/ui/GlobalStatusUpdate";
import GlobalDeleteConfirmation from "@/components/ui/GlobalDeleteConfirmation";
import permissions from "@/constant/permissions";
import { employeeName, value, person, statusOptions } from "../bankFields";
// Status permission-সহ creator ও employee ID দেখায়।
function BankStatusCell({ row, refresh }) {
  const { user } = useSelector((state) => state.auth);
  const allowed = new AuthorizationService(user || null).canRender(
    [permissions.bankList.approved],
    user?.permissions || []
  );
  return (
    <div className="employee-cell">
      <span
        className="global-table-status"
        data-status={String(row.status || "")
          .trim()
          .toLowerCase()}
      >
        {allowed ? (
          <GlobalStatusUpdate
            details={row}
            label={row.status}
            title="Bank account status update"
            recordLabel={employeeName(row)}
            options={statusOptions}
            onUpdate={(id, status) =>
              new BankListService().updateStatus(id, status)
            }
            onSuccess={refresh}
          />
        ) : (
          <span className="btn">{value(row.status)}</span>
        )}
      </span>
      <small>By {person(row.crBy)}</small>
      <small>Employee {value(row.employee?.emp_id)}</small>
    </div>
  );
}
// Status, view, edit এবং delete modal সহ row action menu পরিচালনা করে।
function Actions({ row, refresh }) {
  const { user } = useSelector((state) => state.auth),
    authorization = new AuthorizationService(user || null);
  const can = (permission) =>
    authorization.canRender([permission], user?.permissions || []);
  const [statusOpen, setStatusOpen] = useState(false),
    [deleteOpen, setDeleteOpen] = useState(false);
  const items = [
    {
      label: "Status",
      icon: "heroicons:arrow-path",
      onClick: () => setStatusOpen(true),
      permission: permissions.bankList.approved,
    },
    {
      label: "View",
      icon: "heroicons:eye",
      to: "/banklist-details/" + row.id,
      permission: permissions.bankList.read,
    },
    {
      label: "Edit",
      icon: "heroicons:pencil-square",
      to: "/banklist-edit/" + row.id,
      permission: permissions.bankList.update,
    },
    {
      label: "Delete",
      icon: "heroicons:trash",
      danger: true,
      onClick: () => setDeleteOpen(true),
      permission: permissions.bankList.delete,
    },
  ].filter((item) => can(item.permission));
  return (
    <>
      <TableActionMenu
        label={"Actions for " + employeeName(row)}
        items={items}
      />
      <GlobalStatusUpdate
        details={row}
        label={row.status}
        title="Bank account status update"
        recordLabel={employeeName(row)}
        options={statusOptions}
        open={statusOpen}
        setOpen={setStatusOpen}
        hideTrigger
        onUpdate={(id, status) =>
          new BankListService().updateStatus(id, status)
        }
        onSuccess={refresh}
      />
      <GlobalDeleteConfirmation
        id={row.id}
        name={employeeName(row)}
        title="Delete bank account"
        open={deleteOpen}
        setOpen={setDeleteOpen}
        hideTrigger
        onDelete={(id) => new BankListService().delete(id)}
        onSuccess={refresh}
      />
    </>
  );
}
// Employee, bank, account, status এবং row action columns বানায়।
export default function useBankListColumns(refresh) {
  return [
    {
      name: "Employee",
      width: "18%",
      sortable: true,
      selector: employeeName,
      cell: (row) => (
        <div className="employee-cell">
          <strong>{employeeName(row)}</strong>
          <small>{value(row.employee?.emp_id)}</small>
        </div>
      ),
    },
    {
      name: "Bank & Branch",
      width: "15%",
      sortable: true,
      selector: (row) => row.bankName,
      cell: (row) => (
        <div className="employee-cell">
          <strong>{value(row.bankName)}</strong>
          <small>{value(row.bankBranch)}</small>
        </div>
      ),
    },
    {
      name: "Account",
      width: "18%",
      cell: (row) => (
        <div className="employee-cell">
          <strong>{value(row.accountHolder)}</strong>
          <small>{value(row.accountNo)}</small>
        </div>
      ),
    },
    {
      name: "Routing number",
      width: "10%",
      cell: (row) => <span>{value(row.routingNo)}</span>,
    },
    {
      name: "Note",
      width: "17%",
      cell: (row) => <span>{value(row.note)}</span>,
    },
    {
      name: "Status / Creator",
      width: "14%",
      cell: (row) => <BankStatusCell row={row} refresh={refresh} />,
    },
    {
      name: "Actions",
      width: "8%",
      cell: (row) => <Actions row={row} refresh={refresh} />,
    },
  ];
}
