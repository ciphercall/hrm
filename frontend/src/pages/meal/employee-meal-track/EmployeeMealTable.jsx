import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import { dateLabel } from "../employeeMealTrackFields";

// এক দিনের meal ও sector details-সহ ফলাফল এবং মোট summary table-এ দেখাই।
export default function EmployeeMealTable({ query, rows, caption, loading }) {
  const total = rows.reduce((sum, row) => sum + row.total, 0);
  const sectors = new Set(
    rows.flatMap((row) => row.sectors.map((sector) => sector.name))
  ).size;
  const columns = [
    {
      name: "Date",
      width: "25%",
      sortable: true,
      selector: (row) => row.date,
      cell: (row) => <strong>{dateLabel(row.date)}</strong>,
    },
    {
      name: "Sector / Meals",
      width: "55%",
      cell: (row) => (
        <div>
          {row.sectors.map((sector, index) => (
            <p key={index}>
              {sector.name}{" "}
              <strong className="meal-track-count">{sector.count}</strong>
            </p>
          ))}
        </div>
      ),
    },
    {
      total: true,
      name: "Total meals",
      width: "20%",
      sortable: true,
      selector: (row) => row.total,
      cell: (row) => <strong>{row.total}</strong>,
    },
  ];
  return (
    <GlobalTable
      showColumnTotals
      key={JSON.stringify(query)}
      title="Employee Meal Overview"
      description={caption}
      data={rows}
      columns={columns}
      loading={loading}
      summary={
        <>
          <span>
            <strong>{rows.length}</strong> Recorded days
          </span>
          <span>
            <strong>{total}</strong> Meals
          </span>
          <span>
            <strong>{sectors}</strong> Sectors
          </span>
        </>
      }
    />
  );
}
