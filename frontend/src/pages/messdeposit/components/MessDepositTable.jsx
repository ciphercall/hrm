import React, { useEffect, useMemo, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import MessDepositService from "@/services/MessDepositService";
import AuthorizationService from "@/services/AuthorizationService";
import permissions from "@/constant/permissions";
import { Actions, StatusCell } from "../../bazar/BazarCommon";
import {
  money,
  numeric,
  person,
  sectorName,
  dateLabel,
} from "../../bazar/bazarFields";
import { departmentName, monthlyTotal, employeeName } from "../depositFields";
import MessDepositSelectionStatus from "./MessDepositSelectionStatus";

// Deposit table-এ transaction, employee, balances, note এবং approval দেখায়।
export default function MessDepositTable({ model }) {
  const rows = model.report.data;
  const { user } = useSelector((state) => state.auth);
  const canUpdateStatus = new AuthorizationService(user || null).canRender(
    [permissions.messDeposit.approved],
    user?.permissions || []
  );
  const [selected, setSelected] = useState(() => new Map());
  const [allFilteredSelected, setAllFilteredSelected] = useState(false);
  const [excludedIds, setExcludedIds] = useState(() => new Set());
  const [preparingUpdate, setPreparingUpdate] = useState(false);
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [statusRows, setStatusRows] = useState([]);
  const selectAllRef = useRef(null);
  const queryRef = useRef(model.query);
  queryRef.current = model.query;
  const selectedRows = useMemo(() => [...selected.values()], [selected]);
  const totalRows = model.report.total || rows.length;
  const selectedCount = allFilteredSelected
    ? Math.max(0, totalRows - excludedIds.size)
    : selected.size;

  useEffect(() => {
    setSelected(new Map());
    setAllFilteredSelected(false);
    setExcludedIds(new Set());
  }, [model.query]);

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate =
        selectedCount > 0 && selectedCount < totalRows;
    }
  }, [selectedCount, totalRows]);

  function toggleRow(row, checked) {
    if (allFilteredSelected) {
      setExcludedIds((current) => {
        const next = new Set(current);
        if (checked) next.delete(row.id);
        else next.add(row.id);
        return next;
      });
      return;
    }
    setSelected((current) => {
      const next = new Map(current);
      if (checked) next.set(row.id, row);
      else next.delete(row.id);
      return next;
    });
  }

  function isRowSelected(row) {
    return allFilteredSelected
      ? !excludedIds.has(row.id)
      : selected.has(row.id);
  }

  function toggleAllFiltered(checked) {
    if (!checked) {
      setSelected(new Map());
      setAllFilteredSelected(false);
      setExcludedIds(new Set());
      return;
    }
    setSelected(new Map());
    setExcludedIds(new Set());
    setAllFilteredSelected(true);
  }

  async function openStatusUpdate() {
    if (preparingUpdate || selectedCount === 0) return;
    if (!allFilteredSelected) {
      setStatusRows(selectedRows);
      setStatusDialogOpen(true);
      return;
    }

    setPreparingUpdate(true);
    const queryKey = JSON.stringify(model.query);
    try {
      const filteredRows = await model.fetchAllFiltered();
      if (JSON.stringify(queryRef.current) !== queryKey) return;
      const selectedRowsForUpdate = filteredRows.filter(
        (row) => !excludedIds.has(row.id)
      );
      if (selectedRowsForUpdate.length !== selectedCount) {
        throw new Error("The full filtered result could not be loaded.");
      }
      setStatusRows(selectedRowsForUpdate);
      setStatusDialogOpen(true);
    } catch (error) {
      console.error(error);
      toast.error("Unable to load selected deposits. Please try again.");
    } finally {
      setPreparingUpdate(false);
    }
  }

  function removeUpdatedRows(ids) {
    if (!ids.length) return;
    if (allFilteredSelected) {
      setExcludedIds((current) => new Set([...current, ...ids]));
      return;
    }
    setSelected((current) => {
      const next = new Map(current);
      ids.forEach((id) => next.delete(id));
      return next;
    });
  }

  const selectionColumn = {
    name: "Select",
    width: "56px",
    minWidth: "56px",
    header: (
      <input
        ref={selectAllRef}
        type="checkbox"
        aria-label="Select all filtered mess deposits"
        title="Select all filtered deposits"
        checked={totalRows > 0 && selectedCount === totalRows}
        disabled={model.loading || preparingUpdate || totalRows === 0}
        onChange={(event) => toggleAllFiltered(event.target.checked)}
        className="h-4 w-4 cursor-pointer accent-teal-600"
      />
    ),
    cell: (row) => (
      <input
        type="checkbox"
        aria-label={`Select deposit ${row.messDepositId || row.id}`}
        checked={isRowSelected(row)}
        disabled={model.loading || preparingUpdate}
        onChange={(event) => toggleRow(row, event.target.checked)}
        className="h-4 w-4 cursor-pointer accent-teal-600"
      />
    ),
  };
  const columns = [
    {
      name: "Deposit / Date",
      width: "10%",
      sortable: true,
      selector: (row) => row.tDate,
      cell: (row) => (
        <div>
          <strong>{row.messDepositId || row.id}</strong>
          <p>{dateLabel(row.tDate)}</p>
        </div>
      ),
    },
    {
      name: "Employee / Sector",
      width: "17%",
      sortable: true,
      selector: sectorName,
      cell: (row) => (
        <div>
          <strong>{employeeName(row)}</strong>
          <p>
            {row.employee?.emp_id || "—"} · {sectorName(row)}
          </p>
        </div>
      ),
    },
    {
      name: "Department",
      width: "9%",
      selector: departmentName,
    },
    {
      total: { Amount: "dAmount" },
      name: "Type / Amount",
      width: "13%",
      sortable: true,
      selector: (row) => row.tType,
      cell: (row) => (
        <div>
          <strong>{row.tType || "—"}</strong>
          <p
            className={
              numeric(row.dAmount) < 0 ? "deposit-withdraw" : "deposit-credit"
            }
          >
            {money(row.dAmount)}
          </p>
        </div>
      ),
    },
    {
      name: "Cumulative / Monthly",
      width: "15%",
      selector: (row) => numeric(row.totalDepAmount),
      cell: (row) => (
        <div>
          <p>
            <strong>Cumulative:</strong>{" "}
            {row.totalDepAmount == null ? "—" : money(row.totalDepAmount)}
          </p>
          <p>
            <strong>Monthly net:</strong> {money(monthlyTotal(rows, row))}
          </p>
        </div>
      ),
    },
    {
      name: "Note",
      width: "14%",
      selector: (row) => row.note || "",
      cell: (row) => (
        <span className="deposit-note-cell">{row.note || "—"}</span>
      ),
    },
    {
      name: "Status / Approval",
      width: "14%",
      cell: (row) => (
        <div>
          <StatusCell
            kind="messDeposit"
            service={MessDepositService}
            details={row}
            onSuccess={model.refresh}
          />
          <p>By {person(row.crBy)}</p>
          <p>Approved by {person(row.appBy)}</p>
        </div>
      ),
    },
    {
      name: "Actions",
      width: "8%",
      cell: (row) => (
        <Actions
          row={row}
          kind="messDeposit"
          service={MessDepositService}
          view={"/messdeposit-details/" + row.id}
          edit={"/messdeposit-update/" + row.id}
          onSuccess={model.refresh}
        />
      ),
    },
  ];
  return (
    <>
      {canUpdateStatus && selectedCount > 0 && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-700/30 bg-teal-900/10 px-4 py-3 dark:bg-teal-400/5">
          <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
            {`${selectedCount.toLocaleString()} deposits selected`}
          </span>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={model.loading || preparingUpdate}
              onClick={openStatusUpdate}
              className="employee-button primary"
            >
              {preparingUpdate
                ? "Loading selected deposits…"
                : "Update selected one by one"}
            </button>
            <button
              type="button"
              disabled={preparingUpdate}
              onClick={() => {
                setSelected(new Map());
                setAllFilteredSelected(false);
                setExcludedIds(new Set());
              }}
              className="employee-button"
            >
              Clear selection
            </button>
          </div>
        </div>
      )}
      <GlobalTable
        showColumnTotals
        key={JSON.stringify(model.query)}
        title="Mess Deposit Overview"
        data={rows}
        columns={canUpdateStatus ? [selectionColumn, ...columns] : columns}
        rowClassName={(row) => (isRowSelected(row) ? "is-selected" : "")}
        loading={model.loading}
        {...(model.report.server
          ? {
              currentPage: model.page,
              rowsPerPage: model.report.perPage,
              totalRows: model.report.total,
              onPageChange: model.setPage,
              onRowsPerPageChange: (value) => {
                model.setLimit(value);
                model.setPage(1);
              },
              rowsPerPageOptions: [30, 50, 100],
            }
          : {})}
        summary={
          <>
            <span>
              <strong>{rows.length}</strong> Records
            </span>
            <span>
              <strong>
                {money(
                  rows.reduce(
                    (sum, row) => sum + Math.max(0, numeric(row.dAmount)),
                    0
                  )
                )}
              </strong>{" "}
              Deposits
            </span>
            <span>
              <strong>
                {money(
                  rows.reduce(
                    (sum, row) =>
                      sum + Math.abs(Math.min(0, numeric(row.dAmount))),
                    0
                  )
                )}
              </strong>{" "}
              Withdrawals
            </span>
            <span>
              <strong>
                {money(
                  rows.reduce((sum, row) => sum + numeric(row.dAmount), 0)
                )}
              </strong>{" "}
              Net on this page
            </span>
          </>
        }
      />
      {canUpdateStatus && (
        <MessDepositSelectionStatus
          open={statusDialogOpen}
          setOpen={setStatusDialogOpen}
          rows={statusRows}
          onComplete={removeUpdatedRows}
          onRefresh={model.refresh}
        />
      )}
    </>
  );
}
