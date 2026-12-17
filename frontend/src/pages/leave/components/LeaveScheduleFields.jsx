import Select from "react-select";
// Employee, leave type এবং date controls দেখায়।
function LeaveScheduleFields({
  form,
  change,
  employeeOptions,
  typeOptions,
  employee,
  saving,
}) {
  const selects = [
    ["employeeId", "Employee", employeeOptions],
    ["leaveTypeId", "Leave type", typeOptions],
  ];
  const dates = [
    ["startDate", "Start date"],
    ["endDate", "End date"],
  ];

  return (
    <>
      {selects.map(([key, label, options]) => (
        <div className="employee-form-field" key={key}>
          <label htmlFor={`leave-${key}`}>{label} *</label>
          <Select
            inputId={`leave-${key}`}
            className="react-select"
            classNamePrefix="select"
            options={options}
            value={options.find((option) => option.value === form[key]) || null}
            onChange={(option) => change(key, option?.value || "")}
            isDisabled={saving}
            isSearchable
            required
          />
          {key === "employeeId" && employee?.balance != null && (
            <small>Remaining leave: {employee.balance}</small>
          )}
        </div>
      ))}
      {dates.map(([key, label]) => (
        <div className="employee-form-field" key={key}>
          <label htmlFor={`leave-${key}`}>{label} *</label>
          <input
            id={`leave-${key}`}
            type="date"
            required
            value={form[key]}
            min={key === "endDate" ? form.startDate : undefined}
            onChange={(event) => change(key, event.target.value)}
          />
        </div>
      ))}
    </>
  );
}

export default LeaveScheduleFields;
