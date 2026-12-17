import dayjs from "dayjs";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import { count } from "../mealCostSummaryFields";

// কর্মীভিত্তিক দৈনিক meal, গড় খরচ, মোট পরিমাণ ও অন্যান্য sector দেখাই।
export default function MealCostSummaryTable({
  headers,
  rows,
  totals,
  month,
  loading,
}) {
  const columns = [
    {
      name: "SN",
      width: "48px",
      selector: (row) => row.sn,
      sticky: true,
      stickyLeft: "0px",
    },
    {
      name: "Employee",
      width: "260px",
      minWidth: "260px",
      sortable: true,
      selector: (row) => row.name,
      sticky: true,
      stickyLeft: "48px",
      cell: (row) => (
        <div>
          <strong>{row.name}</strong>
          {row.outsider && <p className="meal-summary-outsider">Outsider</p>}
        </div>
      ),
    },
    ...headers.map((day, index) => ({
      total: true,
      name: (
        <span>
          {dayjs(month + "-" + String(day).padStart(2, "0")).format("DD")}
          <small>
            {dayjs(month + "-" + String(day).padStart(2, "0")).format(
              "MMM · ddd"
            )}
          </small>
        </span>
      ),
      width: "70px",
      minWidth: "70px",
      selector: (row) => row.history[index],
      cell: (row) => {
        const value = row.history[index];
        return (
          <span
            className={`meal-summary-value ${value === "—" ? "is-empty" : Number(value) === 0 ? "is-zero" : ""}`}
          >
            {value}
          </span>
        );
      },
    })),
    {
      total: true,
      name: "Total meals",
      width: "90px",
      minWidth: "90px",
      sortable: true,
      selector: (row) => row.total,
      cell: (row) => (
        <span className="meal-summary-value is-total">{row.total}</span>
      ),
    },
    {
      name: "Average cost",
      width: "100px",
      minWidth: "100px",
      selector: (row) => row.average,
      cell: (row) => (
        <span className="meal-summary-value is-amount">
          {row.average ?? "—"}
        </span>
      ),
    },
    {
      total: true,
      name: "Amount",
      width: "110px",
      minWidth: "110px",
      sortable: true,
      selector: (row) => row.amount,
      cell: (row) => (
        <span className="meal-summary-value is-amount">{row.amount}</span>
      ),
    },
    {
      total: true,
      name: "Other sector",
      width: "150px",
      minWidth: "150px",
      selector: (row) => row.other,
      cell: (row) => (
        <div>
          <strong>{row.other}</strong>
          {row.breakdown && <p>{row.breakdown}</p>}
        </div>
      ),
    },
  ];
  return (
    <GlobalTable
      showColumnTotals
      horizontalEdgeControl
      title="Meal Cost Overview"
      description="Amounts use each employee’s average cost and are rounded as before. Other sector meals are shown separately."
      columns={columns}
      data={rows}
      loading={loading}
      summary={
        <>
          <span>
            <strong>{rows.length}</strong> Employees
          </span>
          <span>
            <strong>{totals.total}</strong> Meals
          </span>
          <span>
            <strong>{totals.amount.toLocaleString()}</strong> Total amount
          </span>
          <span>
            <strong>{totals.other}</strong> Other sector meals
          </span>
        </>
      }
    />
  );
}

// প্রতিদিন এবং সব কর্মীর মোট meal ও খরচ যোগ করে print-এ ব্যবহারের total row বানাই।
export function makeMealCostTotals(headers, rows) {
  return {
    id: "summary-total",
    sn: "",
    name: "Total",
    history: headers.map((_, index) =>
      rows.reduce((sum, row) => sum + count(row.history[index]), 0)
    ),
    total: rows.reduce((sum, row) => sum + row.total, 0),
    amount: rows.reduce((sum, row) => sum + row.amount, 0),
    other: rows.reduce((sum, row) => sum + row.other, 0),
  };
}
