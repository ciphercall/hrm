import React from "react";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import CandidateImage from "../CandidateImage";
import CandidateActionMenu from "@/components/encaps/candidates/CandidateActionMenu";
import UpdateCandidateStatus from "@/components/encaps/candidates/UpdateCandidateStatus";
import {
  candidateName,
  dateLabel,
  detailFields,
  fileUrl,
  value,
} from "../candidateFields";
import Icon from "@/components/ui/Icon";

// Expanded candidate row-তে candidateFields-এর extra information দেখায়।
function Expanded({ data }) {
  return (
    <div className="candidate-expanded">
      {detailFields.map((field) => (
        <div key={field.key}>
          <strong>{field.label}</strong>
          <p>{field.value(data)}</p>
        </div>
      ))}
    </div>
  );
}

// Candidate identity, contact, recruitment, qualification, status ও actions দেখায়।
export default function CandidateTable({ model }) {
  const columns = [
    {
      name: "Candidate",
      width: "15%",
      sortable: true,
      selector: candidateName,
      cell: (row) => (
        <div className="candidate-identity">
          <CandidateImage src={row.image} gender={row.gender} />
          <div className="employee-cell">
            <strong>{candidateName(row)}</strong>
            <small>{value(row.candidateCode)}</small>
          </div>
        </div>
      ),
    },
    {
      name: "Contact",
      width: "11%",
      sortable: true,
      selector: (row) => row.phoneNumber,
      cell: (row) => (
        <div className="employee-cell">
          <strong>{value(row.phoneNumber)}</strong>
          <small>{value(row.email)}</small>
        </div>
      ),
    },
    {
      name: "Recruitment",
      width: "11%",
      sortable: true,
      selector: (row) => row.circular?.cName,
      cell: (row) => (
        <div className="employee-cell">
          <strong>{value(row.circular?.cName)}</strong>
          <small>{value(row.circular?.cId)}</small>
        </div>
      ),
    },
    {
      name: "Gender",
      width: "6%",
      sortable: true,
      selector: (row) => row.gender,
      cell: (row) => value(row.gender),
    },
    {
      name: "Date of birth",
      width: "9%",
      sortable: true,
      selector: (row) => row.birthDate,
      cell: (row) => dateLabel(row.birthDate),
    },
    {
      name: "Blood Group",
      width: "6%",
      sortable: true,
      selector: (row) => row.bloodGroup,
      cell: (row) => value(row.bloodGroup),
    },
    {
      name: "Marital Status",
      width: "8%",
      sortable: true,
      selector: (row) => row.maritalStatus,
      cell: (row) => value(row.maritalStatus),
    },
    {
      name: "Qualification",
      width: "16%",
      sortable: true,
      selector: (row) => row.education,
      cell: (row) => (
        <div className="employee-cell">
          <strong>{value(row.education)}</strong>
          <small>Experience: {value(row.experience)}</small>
          <small>Expected: {value(row.expectedSalary)}</small>
          {fileUrl(row.cvFile) && (
            <a
              className="candidate-file-link"
              href={fileUrl(row.cvFile)}
              target="_blank"
              rel="noopener noreferrer"
            >
              View CV <Icon icon="heroicons:arrow-top-right-on-square" />
            </a>
          )}
        </div>
      ),
    },
    {
      name: "Status / Creator",
      width: "10%",
      cell: (row) => (
        <div className="employee-cell">
          <div className="global-table-status" data-status={row.status}>
            <Renderer
              permissions={[permissions.candidate.approved]}
              status={row.status}
            >
              <UpdateCandidateStatus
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
        <CandidateActionMenu row={row} onSuccess={model.refresh} />
      ),
    },
  ];
  return (
    <GlobalTable
      showColumnTotals
      title="Candidate Overview"
      columns={columns}
      data={model.rows}
      totalRows={model.total}
      loading={model.loading}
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
      summary={
        <>
          <span>
            <strong>{model.rows.length}</strong> Candidates
          </span>
          <span>
            <strong>
              {
                model.rows.filter(
                  (row) =>
                    String(row.status).trim().toLowerCase() === "selected"
                ).length
              }
            </strong>{" "}
            Selected
          </span>
          <span>On this page</span>
        </>
      }
    />
  );
}
