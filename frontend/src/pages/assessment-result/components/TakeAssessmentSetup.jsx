import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import ReactSelect from "react-select";
import Flatpickr from "react-flatpickr";

// Sector, employee type, date ও assessment-এর input এবং load action দেখায়।
export default function TakeAssessmentSetup({
  sectors,
  assessments,
  sector,
  empType,
  date,
  assessment,
  isLoading,
  onSectorChange,
  onTypeChange,
  onDateChange,
  onAssessmentChange,
  onLoad,
}) {
  const assessmentOptions = assessments
    ?.filter((item) => item.sector?.id === sector?.value)
    ?.map((item) => ({ label: item?.name, value: item?.id }));

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-2 rounded-xl p-4 shadow-neutral-400 my-4 border-[1px] border-primary-500">
      <div>
        <label className="form-label">Select Sector</label>
        <ReactSelect
          className="react-select"
          classNamePrefix="select"
          options={sectors}
          value={sector}
          onChange={onSectorChange}
        />
      </div>
      <Select
        options={[
          { label: "Officer", value: "Officer" },
          { label: "Worker", value: "Worker" },
        ]}
        label="Employee type"
        value={empType}
        onChange={onTypeChange}
      />
      <div>
        <label className="form-label">Date</label>
        <Flatpickr
          value={date}
          className="form-control py-2"
          onChange={onDateChange}
        />
      </div>
      <div>
        <label className="form-label">Select Assessment</label>
        <ReactSelect
          className="react-select"
          classNamePrefix="select"
          options={assessmentOptions}
          value={assessment}
          onChange={onAssessmentChange}
        />
      </div>
      <div />
      <div className="flex items-center justify-end my-4">
        <Button
          text="Load"
          className="bg-primary-500 btn-primary btn-sm"
          onClick={onLoad}
          isLoading={isLoading}
          disabled={isLoading}
        />
      </div>
    </div>
  );
}
