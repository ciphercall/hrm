import Button from "@/components/ui/Button";
import ReactSelect from "react-select";
import Select from "@/components/ui/Select";

// Sector, department, assessment ও সময়ের filter এবং search/reset/print action দেখাই।
export default function AssessmentReportFilters({ model }) {
  const {
    assessment,
    assessmentFor,
    assessmentForOptions,
    assessmentOptions,
    department,
    departments,
    endDate,
    handlePrint,
    handleReset,
    handleSearch,
    month,
    report,
    sector,
    sectors,
    serviceBillMinPercentage,
    setAssessment,
    setAssessmentFor,
    setDepartment,
    setEndDate,
    setMonth,
    setSector,
    setServiceBillMinPercentage,
    setStartDate,
    setStatus,
    setWeeklyOrMonthly,
    startDate,
    status,
    weeklyOrMonthly,
  } = model;
  return (
    <>
      <div className="border border-primary-500 rounded-md p-3 print:hidden">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-x-3 gap-y-2">
          {/* Sector */}
          <div>
            <label className="form-label text-xs mb-1">Sector</label>

            <ReactSelect
              className="react-select"
              classNamePrefix="select"
              options={sectors}
              value={sector}
              onChange={(value) => {
                setSector(value);
                setAssessment(null);
              }}
              placeholder="All Sector"
              isClearable
            />
          </div>

          {/* Department */}
          <div>
            <label className="form-label text-xs mb-1">Department</label>

            <ReactSelect
              className="react-select"
              classNamePrefix="select"
              options={departments}
              value={department}
              onChange={(value) => {
                setDepartment(value);
                setAssessment(null);
              }}
              placeholder="All Department"
              isClearable
            />
          </div>

          {/* Assessment For */}
          <div>
            <label className="form-label text-xs mb-1">Assessment For</label>

            <Select
              //label='Assessment For'
              placeholder="All Assessment For"
              options={[
                {
                  label: "All Assessment For",
                  value: "",
                },
                ...assessmentForOptions,
              ]}
              value={assessmentFor}
              onChange={(e) => {
                setAssessmentFor(e.target.value);

                setAssessment(null);
              }}
            />
          </div>
          {/* Weekly / Monthly */}
          <div>
            <label className="form-label text-xs mb-1">Weekly/Monthly</label>

            <Select
              // label='Weekly/Monthly'
              placeholder="All"
              options={[
                {
                  label: "All",
                  value: "",
                },
                {
                  label: "Weekly",
                  value: "Weekly",
                },
                {
                  label: "Monthly",
                  value: "Monthly",
                },
              ]}
              value={weeklyOrMonthly}
              onChange={(e) => {
                setWeeklyOrMonthly(e.target.value);

                setAssessment(null);
              }}
            />
          </div>
          {/* Assessment */}
          <div>
            <label className="form-label text-xs mb-1">Assessment</label>

            <ReactSelect
              className="react-select"
              classNamePrefix="select"
              options={assessmentOptions}
              value={assessment}
              onChange={setAssessment}
              placeholder="All Assessment"
              isClearable
            />
          </div>

          {/* Assessment Month */}
          <div>
            <label className="form-label text-xs mb-1">Assessment Month</label>

            <input
              type="month"
              className="form-control h-[38px]"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
            />
          </div>

          {/* Start Date */}
          <div>
            <label className="form-label text-xs mb-1">Result Start Date</label>

            <input
              type="date"
              className="form-control h-[38px]"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          {/* End Date */}
          <div>
            <label className="form-label text-xs mb-1">Result End Date</label>

            <input
              type="date"
              className="form-control h-[38px]"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>

          {/* Status */}
          <div>
            <label className="form-label text-xs mb-1">Status</label>

            <Select
              //label='Status'
              placeholder="All Status"
              options={[
                {
                  label: "All Status",
                  value: "",
                },
                {
                  label: "Pending",
                  value: "pending",
                },
                {
                  label: "Approved",
                  value: "approved",
                },
                {
                  label: "Declined",
                  value: "declined",
                },
              ]}
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            />
          </div>

          {/* Service Bill Minimum Percentage */}
          <div>
            <label className="form-label text-xs mb-1">
              Service Bill Min. %
            </label>

            <div className="relative">
              <input
                type="number"
                min="0"
                max="100"
                step="0.01"
                className="form-control h-[38px] pr-8"
                value={serviceBillMinPercentage}
                onChange={(e) => {
                  const value = e.target.value;

                  if (value === "") {
                    setServiceBillMinPercentage("");
                    return;
                  }

                  const number = Number(value);

                  if (number >= 0 && number <= 100) {
                    setServiceBillMinPercentage(value);
                  }
                }}
                placeholder="80"
              />

              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">
                %
              </span>
            </div>
          </div>
          {/* Search / Reset Left - Print Right */}
          <div className="xl:col-span-5 flex items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-2">
              <Button
                text="Search"
                icon="heroicons:magnifying-glass"
                className="bg-primary-500 btn-sm"
                onClick={handleSearch}
              />

              <Button
                text="Reset"
                icon="heroicons:arrow-path"
                className="bg-slate-500 btn-sm"
                onClick={handleReset}
              />
            </div>

            {report?.data?.length > 0 ? (
              <Button
                text="Print"
                icon="heroicons:printer"
                className="bg-success-600 btn-sm"
                onClick={handlePrint}
              />
            ) : null}
          </div>
        </div>
      </div>
    </>
  );
}
