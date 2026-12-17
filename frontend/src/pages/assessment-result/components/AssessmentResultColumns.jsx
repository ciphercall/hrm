import React from "react";
import { Actions, StatusCell } from "../../bazar/BazarCommon";
import AssessmentResultService from "@/services/AssessmentResultService";
import { sectorLabelOf } from "../../../utils/sectorDisplay.js";
import { assessmentName } from "../resultFields";
import { dateLabel, person } from "../../bazar/bazarFields";

// Results list-এর table column ও প্রতিটি cell-এর rendering এক জায়গায় রাখে।
export default function createAssessmentResultColumns(refresh) {
  return [
    {
      name: "ID",
      width: "8%",
      sortable: true,
      selector: (row) => row.id,
      cell: (row) => row.id ?? "—",
    },
    {
      name: "Date",
      width: "13%",
      sortable: true,
      selector: (row) => row.date,
      cell: (row) => dateLabel(row.date),
    },
    {
      name: "Sector / Department",
      width: "20%",
      cell: (row) => (
        <div>
          <strong>{sectorLabelOf(row.sector)}</strong>
          <p>{row.department?.name || "—"}</p>
        </div>
      ),
    },
    {
      name: "Assessment",
      width: "18%",
      sortable: true,
      selector: assessmentName,
      cell: (row) => (
        <div>
          <strong>{assessmentName(row)}</strong>
          <p>{row.weeklyOrMonthly || "—"}</p>
        </div>
      ),
    },
    { name: "Assessed by", width: "16%", cell: (row) => person(row.assesedBy) },
    {
      name: "Status",
      width: "15%",
      cell: (row) => (
        <StatusCell
          kind="assessmentResult"
          service={AssessmentResultService}
          details={row}
          onSuccess={refresh}
        />
      ),
    },
    {
      name: "Actions",
      width: "100px",
      cell: (row) => (
        <Actions
          row={row}
          kind="assessmentResult"
          service={AssessmentResultService}
          view={`/asmnt-results-details/${row.id}`}
          edit={`/asmnt-results-update/${row.id}`}
          onSuccess={refresh}
        />
      ),
    },
  ];
}
