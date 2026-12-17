import React from "react";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import Icon from "@/components/ui/Icon";
import InterviewActionMenu from "@/components/encaps/interviews/InterviewActionMenu";
import UpdateInterviewStatus from "@/components/encaps/interviews/UpdateInterviewStatus";
import {
  candidateName,
  dateLabel,
  detailFields,
  value,
} from "../interviewFields";
import { sectorLabelOf } from "../../../utils/sectorDisplay.js";

// Expanded interview row-তে marks, recommendation and notes দেখায়।
function Expanded({ data }) {
  return (
    <div className="interview-expanded">
      {detailFields.map((field) => (
        <div key={field.key}>
          <strong>{field.label}</strong>
          <p>{field.value(data)}</p>
        </div>
      ))}
    </div>
  );
}

// Candidate, role, schedule, assessment, status, and row actions সাজায়।
export default function InterviewTable({ model }) {
  const columns = [
    {
      name: "Candidate / Interview",
      width: "17%",
      sortable: true,
      selector: candidateName,
      cell: (row) => (
        <div className="employee-identity">
          <span className="interview-identity-icon">
            <Icon icon="heroicons:user-circle" />
          </span>
          <div>
            <strong>{candidateName(row)}</strong>
            <small>
              {value(row.candidate?.candidateCode)} · {value(row.interviewId)}
            </small>
          </div>
        </div>
      ),
    },
    {
      name: "Team & Role",
      width: "16%",
      sortable: true,
      selector: (row) => row.designation?.name,
      cell: (row) => (
        <div className="employee-cell">
          <strong>{value(row.designation?.name)}</strong>
          <small>{value(row.company?.nameEn)}</small>
          <small>{sectorLabelOf(row.sector)}</small>
        </div>
      ),
    },
    {
      name: "Schedule",
      width: "13%",
      sortable: true,
      selector: (row) => row.interviewDate,
      cell: (row) => (
        <div className="employee-cell">
          <strong>{dateLabel(row.interviewDate)}</strong>
          <small>{value(row.interviewer)}</small>
        </div>
      ),
    },
    {
      total: true,
      name: "Assessment",
      width: "10%",
      sortable: true,
      selector: (row) => Number(row.totalMarks),
      cell: (row) => (
        <div className="employee-cell">
          <strong>
            {value(row.totalMarks)}{" "}
            <span className="interview-score-max">/ 70</span>
          </strong>
          <small>{value(row.selection)}</small>
        </div>
      ),
    },
    ...[
      ["Experience", "workExperience", "8%"],
      ["Expected Salary", "expectedSalary", "10%"],
      ["Selected Salary", "selectedSalary", "10%"],
    ].map(([name, key, width]) => ({
      name,
      width,
      sortable: true,
      selector: (row) => row[key] ?? "",
      cell: (row) => <div className="employee-cell">{value(row[key])}</div>,
    })),
    {
      name: "Status / Owner",
      width: "8%",
      cell: (row) => (
        <div className="employee-cell">
          <div
            className="global-table-status"
            data-status={row.status?.trim().toLowerCase()}
          >
            <Renderer
              permissions={[permissions.interview.approved]}
              status={row.status}
            >
              <UpdateInterviewStatus
                details={row}
                label={row.status}
                onSuccess={model.refresh}
              />
            </Renderer>
          </div>
          <small>By {value(row.crBy)}</small>
        </div>
      ),
    },
    {
      name: "Actions",
      width: "5%",
      cell: (row) => (
        <InterviewActionMenu row={row} onSuccess={model.refresh} />
      ),
    },
  ];
  return (
    <GlobalTable
      showColumnTotals
      title="Interview Overview"
      columns={columns}
      data={model.rows}
      loading={model.loading}
      totalRows={model.total}
      currentPage={model.query.page}
      rowsPerPage={model.query.limit}
      onPageChange={(page) =>
        model.setQuery((current) => ({ ...current, page }))
      }
      onRowsPerPageChange={(limit) =>
        model.setQuery((current) => ({ ...current, limit, page: 1 }))
      }
      expandableRowsComponent={Expanded}
      getRowLabel={candidateName}
      emptyMessage="No interviews found. Try adjusting your filters."
      summary={
        <div className="circular-summary">
          <span>
            <strong>{model.rows.length}</strong> Interviews
          </span>
          <span>
            <strong>
              {model.rows.filter((row) => row.status === "approved").length}
            </strong>{" "}
            Approved
          </span>
          <span>
            <strong>
              {model.rows.filter((row) => row.status === "hired").length}
            </strong>{" "}
            Hired
          </span>
          <span className="circular-summary-scope">On this page</span>
        </div>
      }
    />
  );
}
