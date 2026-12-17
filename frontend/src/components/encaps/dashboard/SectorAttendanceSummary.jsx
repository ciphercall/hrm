import customStyles from "@/components/ui/data-table-component/CustomStyles";
import initTheme from "@/components/ui/data-table-component/CustomTheme";
import DashboardService from "@/services/DashboardService";
import useSectorCodeMap from "@/hooks/useSectorCodeMap";
import { sectorCodeOf, sectorCodeText } from "../../../utils/sectorDisplay.js";
import React, { useState, useMemo, useEffect } from "react";
import DataTable from "react-data-table-component";
import { useSelector } from "react-redux";

const SectorAttandanceSummary = () => {
  const COLUMNS = [
    {
      name: "Sector",
      sortable: true,
      grow: 2,
      wrap: true,
      selector: (row) => row?.sector,
    },
    {
      name: "Code",
      selector: (row) => sectorCodeText(row),
      cell: (row) => (
        <span className="sector-code-cell">{sectorCodeText(row)}</span>
      ),
    },
    {
      name: "Shift",
      selector: (row) => row?.shift,
    },
    {
      name: "Present",
      sortable: true,
      selector: (row) => row?.presentCount,
    },
    {
      name: "Absent",
      selector: (row) => row?.absentCount,
    },
    {
      name: "Leave",
      selector: (row) => row?.leaveCount,
    },
    {
      name: "Holiday",
      selector: (row) => row?.holidayCount,
    },
  ];

  const [list, setList] = useState([]);
  const columns = useMemo(() => COLUMNS, []);
  const { codeFor, labelFor } = useSectorCodeMap();

  const [getLoading, setGetLoading] = useState(true);

  const [error, setError] = useState(false);
  const [resetPage, setResetPage] = useState(false);
  const [search, setSearch] = useState("");

  const { darkMode } = useSelector((state) => state.layout);

  async function getter() {
    setGetLoading(true);
    setError(false);
    try {
      const data = await new DashboardService().getAttendanceSummary();
      setList(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(true);
    }
    setGetLoading(false);
  }

  //  Call init theme like this
  initTheme();

  const data = useMemo(
    () =>
      list?.map((item) => {
        const sectorId = item?.sectorId ?? item?.sector?.id ?? null;
        const sectorName = item?.sectorName || item?.sector?.name || "";

        return {
          ...item,
          sectorId,
          sector: sectorName || labelFor(sectorId),
          sectorCode: sectorCodeOf(item) ?? codeFor(sectorId),
          shift: item?.shiftName || item?.shiftId,
        };
      }),
    [list, codeFor, labelFor]
  );

  useEffect(() => {
    getter();
  }, []);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5 dark:border-slate-700">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Sector attendance
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Attendance breakdown by sector and shift
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setResetPage((value) => !value);
            }}
            aria-label="Search attendance sectors"
            placeholder="Search sectors…"
            className="w-40 rounded-lg border border-slate-200 bg-transparent px-3 py-2 text-xs text-slate-900 dark:border-slate-600 dark:text-slate-100"
          />
          <button
            type="button"
            onClick={getter}
            disabled={getLoading}
            className="rounded-lg bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-700 disabled:opacity-50 dark:text-emerald-300"
          >
            Refresh
          </button>
        </div>
      </div>
      {error && (
        <p
          role="alert"
          className="p-5 text-sm text-rose-600 dark:text-rose-400"
        >
          Could not load attendance. Refresh to retry.
        </p>
      )}
      <DataTable
        theme={darkMode ? "solarized" : "default"}
        progressPending={getLoading}
        progressComponent={
          <p className="p-8 text-sm text-slate-500">Loading attendance…</p>
        }
        noDataComponent={
          <p className="p-8 text-sm text-slate-500">
            No attendance data available
          </p>
        }
        columns={columns}
        fixedHeader
        fixedHeaderScrollHeight="420px"
        data={
          error
            ? []
            : data.filter((row) =>
                String(row.sector || "")
                  .toLowerCase()
                  .includes(search.trim().toLowerCase())
              )
        }
        paginationResetDefaultPage={resetPage}
        paginationPerPage={10}
        customStyles={customStyles}
        pagination
      />
    </div>
  );
};

export default SectorAttandanceSummary;
