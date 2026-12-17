import { Pdf } from "../bazar/BazarCommon";
import { dateLabel, pdfColumns } from "./employeeMealTrackFields";
import useEmployeeMealTrack from "./employee-meal-track/useEmployeeMealTrack";
import EmployeeMealFilters from "./employee-meal-track/EmployeeMealFilters";
import EmployeeMealTable from "./employee-meal-track/EmployeeMealTable";
import "./EmployeeMealTrack.css";

// Employee meal track page-এর caption, filter, error এবং print/table mode জোড়া দিই।
export default function EmployeeMealTrack({ initialPrint = false }) {
  const model = useEmployeeMealTrack(initialPrint);
  const employee =
    model.employees.find(
      (item) => String(item.value) === String(model.query?.employeeId)
    )?.label || "Selected employee";
  const caption = model.query
    ? `${employee} · ${dateLabel(model.query.startDate)} – ${dateLabel(model.query.endDate)}`
    : "Select an employee and date range to load meal records";
  const total = model.rows.reduce((sum, row) => sum + row.total, 0);

  return (
    <div className="employee-list-page bazar-workspace employee-meal-track">
      <header className="employee-page-heading">
        <div>
          <h1>EMPLOYEE MEAL TRACK</h1>
          <p>{caption}</p>
        </div>
      </header>
      <EmployeeMealFilters model={model} />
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
          title="Employee Meal Track"
          filename="employee-meal-track.pdf"
          data={model.rows}
          totalRows={model.rows.length}
          columns={pdfColumns}
          summarySections={[
            {
              title: "Applied filters",
              fields: [
                { label: "Employee", value: employee },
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
        <EmployeeMealTable
          query={model.query}
          rows={model.rows}
          caption={caption}
          loading={model.loading}
        />
      )}
    </div>
  );
}
