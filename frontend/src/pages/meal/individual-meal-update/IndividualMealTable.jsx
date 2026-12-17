import { getInputPlaceholder } from "@/components/ui/inputPlaceholder";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import { changes, keys, qty } from "../individualMealFields";
import { dateLabel } from "../employeeMealTrackFields";

// Current ও নতুন meal count পাশাপাশি রেখে edit এবং per-meal totals দেখাই।
export default function IndividualMealTable({ model, caption }) {
  const columns = [
    {
      name: "Date",
      width: "25%",
      sortable: true,
      selector: (row) => row.date,
      cell: (row) => <strong>{dateLabel(row.date)}</strong>,
    },
    ...keys.map((key) => ({
      total: {
        Current: (row) => row[key],
        New: (row) => row["new" + key[0].toUpperCase() + key.slice(1)],
      },
      name: key,
      width: "25%",
      cell: (row) => (
        <div className="individual-meal-quantity">
          <span>
            Current <strong>{qty(row[key])}</strong>
          </span>
          <input
            placeholder={getInputPlaceholder({
              label: `${key} on ${row.date}`,
              type: "number",
            })}
            aria-label={`${key} on ${row.date}`}
            type="number"
            min="0"
            step="1"
            value={row["new" + key[0].toUpperCase() + key.slice(1)]}
            disabled={model.saving || model.loading || !model.ready}
            onChange={(event) =>
              model.updateQuantity(row.id, key, event.target.value)
            }
          />
        </div>
      ),
    })),
  ];
  return (
    <GlobalTable
      showColumnTotals
      key={JSON.stringify(model.query)}
      title="Employee Meals"
      description={caption}
      data={model.rows}
      columns={columns}
      loading={model.loading}
      summary={
        <>
          <span>
            <strong>{model.rows.length}</strong> Records
          </span>
          <span>
            <strong>{changes(model.rows).length}</strong> Changed
          </span>
          {keys.map((key) => (
            <span key={key}>
              <strong>
                {model.rows.reduce(
                  (sum, row) =>
                    sum + qty(row["new" + key[0].toUpperCase() + key.slice(1)]),
                  0
                )}
              </strong>{" "}
              {key}
            </span>
          ))}
        </>
      }
    />
  );
}
