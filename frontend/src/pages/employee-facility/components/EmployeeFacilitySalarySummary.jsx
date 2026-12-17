import { employeeFacilityContent } from "../config/content";

/** Gross salary ও allowance-এর যোগফল দেখিয়ে automatic breakdown action দেয়। */
export default function EmployeeFacilitySalarySummary({
  gross,
  allocationTotal,
  onCalculate,
}) {
  const content = employeeFacilityContent.form;

  return (
    <div className="facility-salary-summary">
      <span>
        {content.gross} <strong>{gross || "0"}</strong>
      </span>
      <span>
        {content.allocated} <strong>{allocationTotal}</strong>
      </span>
      <button type="button" className="employee-button" onClick={onCalculate}>
        {content.calculate}
      </button>
    </div>
  );
}
