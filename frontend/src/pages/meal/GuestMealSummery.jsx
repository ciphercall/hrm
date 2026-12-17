import { Pdf } from "../bazar/BazarCommon";
import { dateLabel } from "./employeeMealTrackFields";
import { pdfColumns } from "./guestMealFields";
import useGuestMealView from "./guest-meal-view/useGuestMealView";
import GuestMealFilters from "./guest-meal-view/GuestMealFilters";
import GuestMealTable from "./guest-meal-view/GuestMealTable";
import "./GuestMealSummery.css";

// Guest meal view-এর page layout, applied filters ও print/table mode একত্র করি।
export default function GuestMealSummery({ initialPrint = false }) {
  const model = useGuestMealView(initialPrint);
  const sector =
    model.sectors.find(
      (item) => String(item.value) === String(model.query?.sectorId)
    )?.label || "All sectors";
  const caption = model.query
    ? `${sector} · ${dateLabel(model.query.startDate)} – ${dateLabel(model.query.endDate)}`
    : "Choose a sector and date range to load guest meals";
  const total = model.rows.reduce((sum, row) => sum + row.total, 0);

  return (
    <div className="employee-list-page bazar-workspace guest-meal-view">
      <header className="employee-page-heading">
        <div>
          <h1>GUEST MEAL VIEW</h1>
          <p>{caption}</p>
        </div>
      </header>
      <GuestMealFilters model={model} />
      {(model.error || model.optionError) && (
        <div role="alert" className="employee-error">
          {model.error || model.optionError}
          <button
            type="button"
            onClick={() => model.setRetry((value) => value + 1)}
          >
            Retry
          </button>
        </div>
      )}
      {model.print ? (
        <Pdf
          title="Guest Meal View"
          filename="guest-meal-view.pdf"
          data={model.rows}
          totalRows={model.rows.length}
          columns={pdfColumns}
          summarySections={[
            {
              title: "Applied filters",
              fields: [
                { label: "Sector", value: sector },
                {
                  label: "Period",
                  value: `${model.query.startDate} – ${model.query.endDate}`,
                },
                { label: "Total meals", value: String(total) },
              ],
            },
          ]}
        />
      ) : (
        <GuestMealTable
          query={model.query}
          rows={model.rows}
          caption={caption}
          loading={model.loading}
        />
      )}
    </div>
  );
}
