import dayjs from "dayjs";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import GlobalStatusUpdate from "@/components/ui/GlobalStatusUpdate";
import HrSettingService from "@/services/HrSettingService";
import HrSettingActions from "./HrSettingActions";
import {
  statuses,
  numericFields,
  settingName,
  displayValue,
} from "../hrSettingConfig";

// Index এবং print view একই field definitions ব্যবহার করে।
/** Defines the existing compact table columns, labels, widths, and status actions. */
function tableColumns(refresh) {
  return [
    { name: "ID", width: "3.5%", sortable: true, selector: (row) => row.id },
    {
      name: "Loan Int.",
      headerTitle: "Loan interest",
      width: "5%",
      sortable: true,
      selector: (row) => row.loanInt ?? "—",
    },
    {
      name: "PF Int.",
      headerTitle: "PF interest",
      width: "4.5%",
      sortable: true,
      selector: (row) => row.pfInterest ?? "—",
    },
    {
      name: "Holidays",
      headerTitle: "Total holiday",
      width: "5%",
      sortable: true,
      selector: (row) => row.totalHoliday ?? "—",
    },
    {
      name: "Worker OT",
      headerTitle: "Worker overtime",
      width: "5.5%",
      sortable: true,
      selector: (row) => row.workerOverTimeRate ?? "—",
    },
    {
      name: "Officer OT",
      headerTitle: "Officer overtime",
      width: "5.5%",
      sortable: true,
      selector: (row) => row.officerOverTimeRate ?? "—",
    },
    {
      name: "Guest Meal",
      headerTitle: "Guest meal",
      width: "4.5%",
      sortable: true,
      selector: (row) => row.guestMealRate ?? "—",
    },
    {
      name: "Worker Meal",
      headerTitle: "Worker meal",
      width: "4.5%",
      sortable: true,
      selector: (row) => row.workerMealRate ?? "—",
    },
    {
      name: "HO Meal",
      headerTitle: "Head office meal",
      width: "4.5%",
      sortable: true,
      selector: (row) => row.hOfficeEmpMealRate ?? "—",
    },
    {
      name: "PF Profit",
      width: "4.5%",
      sortable: true,
      selector: (row) => row.pfProfit ?? "—",
    },
    {
      name: "GO Date",
      headerTitle: "Go date",
      width: "5.5%",
      sortable: true,
      selector: (row) => row.goDate || "",
      cell: (row) =>
        row.goDate && dayjs(row.goDate).isValid()
          ? dayjs(row.goDate).format("DD MMM YYYY")
          : "—",
    },
    {
      name: "Mess Deposit",
      headerTitle: "Mess deposit amount",
      width: "5.5%",
      sortable: true,
      selector: (row) => row.messDepositAmount ?? "—",
    },
    {
      name: "Probation",
      headerTitle: "Probation period",
      width: "5%",
      sortable: true,
      selector: (row) => row.probationPeriod ?? "—",
    },
    { name: "Others", width: "7%", selector: (row) => row.others || "—" },
    { name: "Note", width: "7%", selector: (row) => row.note || "—" },
    {
      name: "Created By",
      headerTitle: "Created by",
      width: "6%",
      selector: (row) => row.crBy || "—",
    },
    {
      name: "Status",
      width: "7%",
      cell: (row) => (
        <div
          className="global-table-status"
          data-status={String(row.status || "").toLowerCase()}
        >
          <Renderer
            permissions={[permissions.hrSetting.approved]}
            status={row.status}
          >
            <GlobalStatusUpdate
              details={row}
              options={statuses}
              title="Update HR setting status"
              recordLabel={settingName(row)}
              onUpdate={(id, value) =>
                new HrSettingService().updateStatus(id, value)
              }
              onSuccess={refresh}
              label={row.status}
            />
          </Renderer>
        </div>
      ),
    },
    {
      name: "Actions",
      width: "5%",
      cell: (row) => <HrSettingActions row={row} onSuccess={refresh} />,
    },
  ];
}

/** Builds print columns and detail lines while retaining the compact headers. */
function printColumns() {
  const columns = [
    {
      key: "id",
      label: "ID",
      width: "7%",
      lines: (row) => [displayValue(row.id)],
    },
    ...numericFields.slice(0, 9).map(([key, label]) => ({
      key,
      label,
      width: "9%",
      lines: (row) => [displayValue(row[key])],
    })),
    {
      key: "date",
      label: "Go date",
      width: "10%",
      lines: (row) => [
        row.goDate && dayjs(row.goDate).isValid()
          ? dayjs(row.goDate).format("DD MMM YYYY")
          : "—",
      ],
    },
    ...numericFields.slice(9).map(([key, label]) => ({
      key,
      label,
      width: "9%",
      lines: (row) => [displayValue(row[key])],
    })),
    {
      key: "others",
      label: "Others",
      width: "10%",
      lines: (row) => [displayValue(row.others)],
    },
    {
      key: "note",
      label: "Note",
      width: "10%",
      lines: (row) => [displayValue(row.note)],
    },
    {
      key: "status",
      label: "Status",
      width: "14%",
      fontSize: 7,
      singleLine: true,
      lines: (row) => [displayValue(row.status)],
    },
  ];
  const shortHeaders = {
    loanInt: "Loan",
    pfInterest: "PF",
    totalHoliday: "Hol.",
    workerOverTimeRate: "W OT",
    officerOverTimeRate: "O OT",
    guestMealRate: "G Meal",
    workerMealRate: "W Meal",
    hOfficeEmpMealRate: "HO",
    pfProfit: "PF Profit",
    date: "GO",
    messDepositAmount: "Mess",
    probationPeriod: "Prob.",
    others: "Other",
  };
  return {
    columns: columns.map((column) => ({
      ...column,
      headerLabel: shortHeaders[column.key] || column.label,
      headerFontSize: 8,
      paddingHorizontal: 4,
    })),
    detailFields: columns.map((column) => ({
      label: column.label,
      value: (row) => column.lines(row).join(" · "),
    })),
  };
}

export { tableColumns, printColumns };
