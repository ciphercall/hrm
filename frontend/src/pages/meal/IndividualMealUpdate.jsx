import useIndividualMealUpdate from "./individual-meal-update/useIndividualMealUpdate";
import IndividualMealFilters from "./individual-meal-update/IndividualMealFilters";
import IndividualMealTable from "./individual-meal-update/IndividualMealTable";
import IndividualMealSaveAction from "./individual-meal-update/IndividualMealSaveAction";
import "./IndividualMealUpdate.css";

// Individual meal update screen-এ filter, report, error এবং save action সাজাই।
export default function IndividualMealUpdate() {
  const model = useIndividualMealUpdate();
  const employee =
    model.employees.find(
      (item) => String(item.value) === String(model.query?.employeeId)
    )?.label || "Selected employee";
  const sector =
    model.sectors.find(
      (item) => String(item.value) === String(model.query?.sectorId)
    )?.label || "Selected sector";
  const caption = model.query
    ? `${employee} · ${sector} · ${model.query.startDate} – ${model.query.endDate}`
    : "Select filters and search to load meals.";

  return (
    <div className="employee-list-page bazar-workspace individual-meal-update">
      <header className="employee-page-heading">
        <div>
          <h1>INDIVIDUAL MEAL UPDATE</h1>
          <p>Load employee meals, edit quantities and confirm before saving.</p>
        </div>
      </header>
      <IndividualMealFilters model={model} />
      {(model.error || model.optionError) && (
        <div role="alert" className="employee-error">
          {model.error || model.optionError}
          <button
            type="button"
            disabled={model.saving}
            onClick={() => {
              if (!model.running.current) model.setRetry((value) => value + 1);
            }}
          >
            Retry
          </button>
        </div>
      )}
      <IndividualMealTable model={model} caption={caption} />
      <IndividualMealSaveAction model={model} />
    </div>
  );
}
