import React, { useEffect, useState } from "react";
import ProgressBar from "@/components/ui/ProgressBar";

import defaultAvatar from "@/components/ui/defaultAvatar";
import AssessmentResultService from "@/services/AssessmentResultService";
import SectorService, { sectorLabel } from "@/services/SectorService";
import ReactSelect from "react-select";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
const Customer = () => {
  const [employees, setEmployees] = useState([]);
  const [sectors, setSectors] = useState([]);

  const [month, setMonth] = useState(String(new Date().getMonth() + 1));
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [selectedSector, setSelectedSector] = useState(null);

  // UX
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);

  async function getSupp() {
    try {
      const list = await new SectorService().getSecList();

      const data = list?.map((sec) => ({
        value: sec?.id,
        label: sectorLabel(sec),
        code: sec?.sectorCode,
      }));
      setSectors(data);
    } catch (err) {
      setError("Could not load sectors. Reload the page to retry.");
    }
  }

  async function getLeaderBoard(sectorId, month, year) {
    try {
      setIsLoading(true);
      setError("");
      setLoaded(false);
      setEmployees([]);
      const yearMonth =
        month && year ? `${year}-${String(month).padStart(2, "0")}` : "";
      const data = await new AssessmentResultService().getLeaderBoard(
        sectorId,
        yearMonth,
        1
      );
      setEmployees(Array.isArray(data) ? data : []);
      setLoaded(true);
    } catch (err) {
      setError("Could not load the leaderboard. Try again.");
    }
    setIsLoading(false);
  }

  function getProgressColor(percentage) {
    if (percentage >= 90) {
      return "bg-info-500";
    } else if (percentage >= 80 && percentage < 90) {
      return "bg-success-500";
    } else if (percentage >= 70 && percentage < 80) {
      return "bg-warning-500";
    } else {
      return "bg-danger-500";
    }
  }

  useEffect(() => {
    getSupp();
  }, []);

  return (
    <div className="pb-2">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="my-2">
          <label>Select Sector</label>
          <ReactSelect
            className="react-select z-10"
            classNamePrefix="select"
            options={sectors}
            value={selectedSector}
            onChange={setSelectedSector}
          />
        </div>

        <Select
          label={"Select month"}
          placeholder="Select month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          options={[
            { label: "January", value: 1 },
            { label: "February", value: 2 },
            { label: "March", value: 3 },
            { label: "April", value: 4 },
            { label: "May", value: 5 },
            { label: "June", value: 6 },
            { label: "July", value: 7 },
            { label: "August", value: 8 },
            { label: "September", value: 9 },
            { label: "October", value: 10 },
            { label: "November", value: 11 },
            { label: "December", value: 12 },
          ]}
        />

        <Select
          label={"Select year"}
          placeholder="Select year"
          value={year}
          onChange={(e) => setYear(e.target.value)}
          options={Array.from(
            { length: Math.max(1, new Date().getFullYear() - 2024 + 1) },
            (_, index) => {
              const value = new Date().getFullYear() - index;
              return { label: String(value), value };
            }
          )}
        />

        <Button
          text="Load Leaderboard"
          className="bg-primary-500 btn-primary btn-sm"
          onClick={() => getLeaderBoard(selectedSector?.value, month, year)}
          isLoading={isLoading}
          disabled={isLoading || !selectedSector || !month || !year}
        />
      </div>

      <div className="mt-4" aria-live="polite">
        {error ? (
          <p className="rounded-lg bg-rose-500/10 p-3 text-sm text-rose-600 dark:text-rose-400">
            {error}
          </p>
        ) : isLoading ? (
          <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
            Loading leaderboard…
          </p>
        ) : (
          !employees.length && (
            <p className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500 dark:bg-slate-900/40 dark:text-slate-400">
              {loaded
                ? "No assessment results found for this selection."
                : "Choose a sector and month to view assessment results."}
            </p>
          )
        )}
      </div>
      <div className="grid max-h-[420px] overflow-y-auto grid-cols-1 gap-5 mt-5">
        {employees.map((item, i) => (
          <div
            key={i}
            className="relative z-[1] p-4 rounded md:flex items-center bg-slate-50 dark:bg-slate-900 md:space-x-10 md:space-y-0 space-y-3 rtl:space-x-reverse"
          >
            <div
              className={`${
                item?.active ? "ring-2 ring-[#FFC155]" : ""
              } h-10 w-10 rounded-full relative`}
            >
              <img
                src={item?.imageURL || defaultAvatar(item?.gender)}
                alt=""
                className="w-full h-full rounded-full"
              />
              <span className="h-4 w-4 absolute right-0 bottom-0 rounded-full bg-[#FFC155] border border-white flex flex-col items-center justify-center text-white text-[10px] font-medium">
                {i + 1}
              </span>
            </div>
            <h4 className="text-sm text-slate-600 dark:text-slate-200 font-semibold">
              {item?.employeeName}
            </h4>
            <div className="inline-block text-center bg-slate-900 text-white px-[10px] py-[6px] text-xs font-medium rounded-full min-w-[60px]">
              {item?.percentage}
            </div>
            <div className="flex-1">
              <div className="flex justify-between text-sm font-normal dark:text-slate-300 mb-3">
                <span>Percentage</span>
                <span className="font-normal">{item.percentage}%</span>
              </div>
              <ProgressBar
                value={item.percentage}
                className={getProgressColor(item?.percentage)}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Customer;
