import Select from "react-select";
import { employeeContent } from "../config/content";

/** Candidate বাছাইয়ের control এবং option load-এর অবস্থা দেখায়। */
export default function EmployeeCandidatePicker({
  candidates,
  candidate,
  edit,
  optionsError,
  candidateLoading,
  onSelect,
  onRetry,
}) {
  const { form } = employeeContent;

  return (
    <div className="employee-candidate">
      <label htmlFor="employee-candidate">{form.candidate}</label>
      <Select
        inputId="employee-candidate"
        options={candidates}
        value={candidate}
        onChange={onSelect}
        isDisabled={edit}
        isClearable
        placeholder={form.candidatePlaceholder}
        className="react-select"
        classNamePrefix="select"
      />
      {optionsError && (
        <p role="alert">
          {optionsError}
          <button type="button" onClick={onRetry}>
            {form.retry}
          </button>
        </p>
      )}
      {candidateLoading && <p role="status">{form.candidateLoading}</p>}
    </div>
  );
}
