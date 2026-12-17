import { duration, dateLabel, value } from "../leaveFields";
// Save-এর আগে leave request-এর read-only summary দেখায়।
function LeaveReviewFields({ form, employee, type, original }) {
  const reviewRows = [
    ["Employee", employee?.label],
    ["Leave type", type?.label],
    ["Start date", dateLabel(form.startDate)],
    ["End date", dateLabel(form.endDate)],
    ["Duration", `${duration(form)} days`],
    ["Reason", form.reason],
    ["Note", form.note],
    ["Document", form.document?.name || original?.document],
    ["Force create", form.override ? "Yes" : "No"],
  ];

  return reviewRows.map(([label, input]) => (
    <div className="employee-form-field" key={label}>
      <label>{label}</label>
      <p>{value(input)}</p>
    </div>
  ));
}

export default LeaveReviewFields;
