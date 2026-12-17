import React from "react";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import MealService from "@/services/MealService";
import { Actions, StatusCell } from "../../bazar/BazarCommon";
import {
  numeric,
  person,
  sectorName,
  value,
  dateLabel,
} from "../../bazar/bazarFields";
import { total, editable } from "../mealFields";

// Meal row-এর employee/guest counts, status, actions ও page totals দেখায়।
export default function MealOverviewTable({ model }) {
  const rows = model.report.data;
  const columns = [
    {
      name: "Meal / Date",
      width: "11%",
      sortable: true,
      selector: (row) => row.mDate,
      cell: (row) => (
        <div>
          <strong>{value(row.mealId || row.id)}</strong>
          <p>{dateLabel(row.mDate)}</p>
        </div>
      ),
    },
    { name: "Sector", width: "10%", sortable: true, selector: sectorName },
    {
      total: { Breakfast: "bTotal", Lunch: "lTotal", Dinner: "dTotal" },
      name: "Employee meals",
      width: "14%",
      cell: (row) => (
        <div>
          <p>Breakfast: {numeric(row.bTotal)}</p>
          <p>Lunch: {numeric(row.lTotal)}</p>
          <p>Dinner: {numeric(row.dTotal)}</p>
        </div>
      ),
    },
    {
      total: {
        Breakfast: "guestBTotal",
        Lunch: "guestLTotal",
        Dinner: "guestDTotal",
      },
      name: "Guest meals",
      width: "14%",
      cell: (row) => (
        <div>
          <p>Breakfast: {numeric(row.guestBTotal)}</p>
          <p>Lunch: {numeric(row.guestLTotal)}</p>
          <p>Dinner: {numeric(row.guestDTotal)}</p>
        </div>
      ),
    },
    {
      total: true,
      name: "Other meals",
      width: "8%",
      selector: (row) => numeric(row.otherMealsCount),
    },
    {
      total: true,
      name: "Total",
      width: "8%",
      sortable: true,
      selector: total,
      cell: (row) => <strong>{total(row)}</strong>,
    },
    {
      name: "Note",
      width: "12%",
      selector: (row) => row.note || "",
      cell: (row) => <span className="meal-note-cell">{value(row.note)}</span>,
    },
    {
      name: "Status / Approval",
      width: "17%",
      cell: (row) => (
        <div>
          <StatusCell
            kind="meal"
            service={MealService}
            details={row}
            onSuccess={model.refresh}
          />
          <p>Created by {person(row.crBy)}</p>
          <p>Approved by {person(row.appBy)}</p>
        </div>
      ),
    },
    {
      name: "Actions",
      width: "6%",
      cell: (row) => (
        <Actions
          row={row}
          kind="meal"
          service={MealService}
          view={"/view-meal/" + row.id}
          edit={editable(row.mDate) ? "/update-meal/" + row.id : null}
          onSuccess={model.refresh}
        />
      ),
    },
  ];
  return (
    <GlobalTable
      showColumnTotals
      key={JSON.stringify(model.query)}
      title="Meal Overview"
      columns={columns}
      data={rows}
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
            rowsPerPageOptions: [31, 50, 100],
          }
        : {})}
      summary={
        <>
          <span>
            <strong>{rows.length}</strong> On this page
          </span>
          <span>
            <strong>{rows.reduce((sum, row) => sum + total(row), 0)}</strong>{" "}
            Meals on this page
          </span>
          <span>
            <strong>
              {
                rows.filter(
                  (row) => String(row.status).toLowerCase() === "approved"
                ).length
              }
            </strong>{" "}
            Approved
          </span>
        </>
      }
    />
  );
}
