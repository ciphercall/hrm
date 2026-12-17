import React, { useState } from "react";
import dayjs from "dayjs";
import Icon from "@/components/ui/Icon";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import CircularService from "@/services/CircularService";
import UpdateCircularStatus from "@/components/encaps/circulars/UpdateCircularStatus";
import CircularActionMenu from "@/components/encaps/circulars/CircularActionMenu";

// Status dialog খোলার সময় latest circular details আনে।
function CircularStatusCell({ row, getAll }) {
  const [details, setDetails] = useState(null);
  async function getOne(id) {
    try {
      const data = await new CircularService().getOne(id);
      setDetails(data);
      return data;
    } catch (error) {
      console.log(error);
      throw error;
    }
  }
  return (
    <Renderer
      permissions={[permissions.circular.approved]}
      status={row?.status?.status}
    >
      <UpdateCircularStatus
        onOpen={() => getOne(row?.status.id)}
        label={row?.status?.status}
        details={details}
        onSuccess={getAll}
      />
    </Renderer>
  );
}

// Circular table-এর display columns, status actions, and row actions তৈরি করে।
export default function circularColumns(refreshTable) {
  const detailColumns = [
    ["Job Type", "jobType", "8%"],
    ["Education", "education", "11%"],
    ["Experience", "experience", "9%"],
    ["Salary Range", "salaryRange", "9%"],
  ].map(([name, key, width]) => ({
    name,
    selector: (row) => row[key] ?? "",
    sortable: true,
    width,
    cell: (row) => (
      <div className="py-1 whitespace-normal break-words text-slate-700 dark:text-slate-300">
        {row[key] === "" || row[key] == null ? "—" : row[key]}
      </div>
    ),
  }));
  return [
    {
      name: "Circular",
      selector: (row) => row.cName,
      sortable: true,
      width: "14%",
      cell: (row) => (
        <div className="flex items-center gap-2 py-1">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-base text-indigo-600 dark:bg-slate-700 dark:text-indigo-300">
            <Icon icon="heroicons:briefcase" />
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-slate-900 dark:text-white">
              {row.cName || "—"}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-1 text-xs">
              <span className="font-medium text-indigo-600 dark:text-indigo-300">
                {row.cId || "#" + row.id}
              </span>
              <span className="rounded-md bg-slate-100 px-2 py-1 text-slate-500 dark:bg-slate-700 dark:text-slate-300">
                {row.campaignType || "—"}
              </span>
            </div>
          </div>
        </div>
      ),
    },
    {
      name: "Team & Role",
      selector: (row) => row.department,
      sortable: true,
      width: "13%",
      cell: (row) => (
        <div className="py-1">
          <p className="font-medium">{row.designation || "—"}</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {row.department || "—"}
          </p>
        </div>
      ),
    },
    {
      total: true,
      name: "Openings",
      selector: (row) => row.vacancy,
      sortable: true,
      width: "7%",
      cell: (row) => (
        <div className="flex items-center gap-2">
          <span className="flex h-7 min-w-[28px] items-center justify-center rounded-lg bg-teal-50 px-2 font-semibold text-teal-700 dark:bg-slate-700 dark:text-teal-300">
            {row.vacancy ?? "—"}
          </span>
        </div>
      ),
    },
    ...detailColumns,
    {
      name: "Schedule",
      selector: (row) => row.lastDate,
      sortable: true,
      width: "12%",
      cell: (row) => (
        <div className="my-1 border-l-2 border-indigo-200 pl-2">
          <p className="text-xs text-slate-500">
            Posted{" "}
            <span className="ml-1 text-slate-700 dark:text-slate-300">
              {row.postDate && dayjs(row.postDate).isValid()
                ? dayjs(row.postDate).format("DD MMM YYYY")
                : "—"}
            </span>
          </p>
          <p className="mt-1 text-xs font-medium text-slate-700 dark:text-slate-300">
            Closes{" "}
            <span className="ml-1">
              {row.lastDate && dayjs(row.lastDate).isValid()
                ? dayjs(row.lastDate).format("DD MMM YYYY")
                : "—"}
            </span>
          </p>
        </div>
      ),
    },
    {
      name: "Status / Creator",
      minWidth: "9%",
      cell: (row) => (
        <div className="py-1">
          <div
            className="global-table-status"
            data-status={row.status?.status?.toLowerCase()}
          >
            <CircularStatusCell row={row} getAll={refreshTable} />
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            By {row.crBy || "—"}
          </p>
        </div>
      ),
    },
    {
      name: "Actions",
      width: "5%",
      cell: (row) => <CircularActionMenu row={row} onSuccess={refreshTable} />,
    },
  ];
}
