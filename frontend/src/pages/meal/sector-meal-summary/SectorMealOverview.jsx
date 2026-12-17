import dayjs from "dayjs";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import { count } from "../sectorSummaryFields";

// দৈনিক meal columns, employee rows এবং সমষ্টির সারি তৈরি করে overview table দেখাই।
export default function SectorMealOverview({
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
      total: true,
      name: "Other sector",
      width: "90px",
      minWidth: "90px",
      selector: (row) => row.other,
      cell: (row) => (
        <span className="meal-summary-value is-other">{row.other}</span>
      ),
    },
  ];
  return (
    <GlobalTable
      showColumnTotals
      key={month}
      title="Sector Meal Overview"
      description="Daily counts · Total meals include this sector; other sector meals are shown separately."
      columns={columns}
      data={rows}
      loading={loading}
      horizontalEdgeControl
      summary={
        <>
          <span>
            <strong>{rows.length}</strong> Employees
          </span>
          <span>
            <strong>{totals.total}</strong> Meals
          </span>
          <span>
            <strong>{totals.other}</strong> Other sector meals
          </span>
        </>
      }
    />
  );
}

// সব employee-র প্রতিদিনের meal যোগ করে total row এবং daily totals তৈরি করি।
export function makeSectorMealTotals(headers, rows) {
  return {
    id: "summary-total",
    sn: "",
    name: "Total",
    history: headers.map((_, index) =>
      rows.reduce((sum, row) => sum + count(row.history[index]), 0)
    ),
    total: rows.reduce((sum, row) => sum + row.total, 0),
    other: rows.reduce((sum, row) => sum + row.other, 0),
  };
}
