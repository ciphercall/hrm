import React from "react";
import { getInputPlaceholder } from "@/components/ui/inputPlaceholder";
import { value, money } from "../probationFields";

// Eligible employee ও unsaved proposal inputs-এর table columns তৈরি করে।
export default function createProbationColumns({ change, inputs, loading }) {
  return [
    {
      name: "Employee",
      minWidth: "250px",
      sortable: true,
      selector: (row) => row.nameWithCode,
      cell: (row) => (
        <div className="employee-cell">
          <strong>{value(row.nameWithCode)}</strong>
          <small>
            {value(row.unit)} · {value(row.department?.name)}
          </small>
        </div>
      ),
    },
    {
      name: "Designation",
      minWidth: "250px",
      cell: (row) => (
        <div className="employee-cell">
          <strong>{value(row.presentDesignation)}</strong>
          <input
            className="probation-proposal-input"
            aria-label={`Proposed designation for ${row.nameWithCode}`}
            value={row.proposedDesignationInput}
            onChange={(event) =>
              change(row.id, "proposedDesignation", event.target.value)
            }
            placeholder="Proposed designation"
            disabled={loading}
          />
        </div>
      ),
    },
    {
      name: "Service",
      minWidth: "230px",
      sortable: true,
      selector: (row) => row.joiningDate,
      cell: (row) => (
        <div className="employee-cell">
          <strong>{value(row.serviceAge)}</strong>
          <small>Joined {value(row.joiningDate)}</small>
          <small>Last count {value(row.lastCountDate)}</small>
        </div>
      ),
    },
    {
      total: true,
      name: "Joining salary",
      width: "150px",
      sortable: true,
      selector: (row) => Number(row.joiningSalary),
      cell: (row) => <strong>{money(row.joiningSalary)}</strong>,
    },
    {
      total: { Amount: "incrementProposalInput" },
      name: "Increment proposal",
      minWidth: "190px",
      cell: (row) => (
        <input
          placeholder={getInputPlaceholder({
            label: `Increment proposal for ${row.nameWithCode}`,
            type: "number",
          })}
          className="probation-proposal-input"
          type="number"
          min="0"
          step="0.01"
          aria-label={`Increment proposal for ${row.nameWithCode}`}
          value={
            inputs[row.id]?.incrementProposal ??
            row.incrementProposalInput ??
            ""
          }
          onChange={(event) => {
            const input = event.target.value;
            if (
              input === "" ||
              (Number.isFinite(Number(input)) && Number(input) >= 0)
            )
              change(row.id, "incrementProposal", input);
          }}
          disabled={loading}
        />
      ),
    },
    {
      total: true,
      name: "New salary",
      width: "150px",
      sortable: true,
      selector: (row) => row.totalSalaryInput,
      cell: (row) => (
        <strong className="probation-new-salary">
          {money(row.totalSalaryInput)}
        </strong>
      ),
    },
  ];
}
