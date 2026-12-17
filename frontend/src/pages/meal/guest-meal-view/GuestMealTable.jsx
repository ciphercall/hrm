import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import { dateLabel } from "../employeeMealTrackFields";

// Guest, meal breakdown, total এবং নোটকে একই overview table-এ সাজাই।
export default function GuestMealTable({ query, rows, caption, loading }) {
  const total = rows.reduce((sum, row) => sum + row.total, 0);
  const columns = [
    {
      name: "Date",
      width: "18%",
      sortable: true,
      selector: (row) => row.date,
      cell: (row) => <strong>{dateLabel(row.date)}</strong>,
    },
    {
      name: "Guest",
      width: "25%",
      sortable: true,
      selector: (row) => row.guestName,
      cell: (row) => (
        <div>
          <strong>{row.guestName || "—"}</strong>
          <p>
            {row.guestId} · {row.guestType || "—"}
          </p>
        </div>
      ),
    },
    {
      total: { Breakfast: "breakfast", Lunch: "lunch", Dinner: "dinner" },
      name: "Meals",
      width: "25%",
      cell: (row) => (
        <div>
          <p>
            Breakfast <strong>{row.breakfast}</strong>
          </p>
          <p>
            Lunch <strong>{row.lunch}</strong> · Dinner{" "}
            <strong>{row.dinner}</strong>
          </p>
        </div>
      ),
    },
    {
      total: true,
      name: "Total",
      width: "10%",
      sortable: true,
      selector: (row) => row.total,
    },
    { name: "Note", width: "22%", selector: (row) => row.note },
  ];
  return (
    <GlobalTable
      showColumnTotals
      key={JSON.stringify(query)}
      title="Guest Meal Overview"
      description={caption}
      data={rows}
      columns={columns}
      loading={loading}
      summary={
        <>
          <span>
            <strong>{rows.length}</strong> Records
          </span>
          <span>
            <strong>{total}</strong> Meals
          </span>
          <span>
            <strong>{new Set(rows.map((row) => row.guestId)).size}</strong>{" "}
            Guests
          </span>
        </>
      }
    />
  );
}
