import ReactSelect from "react-select";
import Flatpickr from "react-flatpickr";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import Textinput from "@/components/ui/Textinput";

// Employee KPI তালিকার filter input-গুলো দেখায় এবং বর্তমান filter দিয়ে তালিকা refresh করে।
const EmployeeKpiFilters = ({
  employees,
  sectors,
  filterEmployee,
  setFilterEmployee,
  filterSector,
  setFilterSector,
  filterKpiPerson,
  setFilterKpiPerson,
  filterStatus,
  setFilterStatus,
  start,
  setStart,
  end,
  setEnd,
  getLoading,
  onApply,
}) => (
  <div className="grid grid-cols-1 md:grid-cols-3 gap-2 rounded-xl p-4  shadow-neutral-400 my-4 border-[1px] border-primary-500">
    <div>
      <label className="form-label">Employee</label>
      <ReactSelect
        className="react-select"
        classNamePrefix="select"
        options={employees}
        value={filterEmployee}
        onChange={setFilterEmployee}
      />
    </div>
    <div>
      <label className="form-label">Sector</label>
      <ReactSelect
        className="react-select"
        classNamePrefix="select"
        options={sectors}
        value={filterSector}
        onChange={setFilterSector}
      />
    </div>
    <Textinput
      label="KPI Person"
      type="text"
      placeholder={"KPI Person"}
      value={filterKpiPerson}
      onChange={(e) => setFilterKpiPerson(e.target.value)}
    />
    <Select
      label={"Status"}
      value={filterStatus}
      onChange={(e) => setFilterStatus(e.target.value)}
      options={[
        { label: "Approved", value: "Approved" },
        { label: "Declined", value: "Declined" },
        { label: "Pending", value: "Pending" },
      ]}
      className="my-4"
    />
    <div className="my-2">
      <label className="form-label">Start date</label>
      <Flatpickr
        value={start}
        className="form-control py-2"
        onChange={(date) => setStart(date)}
      />
    </div>

    <div className="my-2">
      <label className="form-label">End date</label>
      <Flatpickr
        value={end}
        className="form-control py-2"
        onChange={(date) => setEnd(date)}
      />
    </div>
    <div className="flex items-end">
      <Button
        className="btn btn-primary btn-sm"
        isLoading={getLoading}
        disabled={getLoading}
        onClick={onApply}
      >
        Apply Filter
      </Button>
    </div>
  </div>
);

export default EmployeeKpiFilters;
