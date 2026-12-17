import test from "node:test";
import assert from "node:assert/strict";
import {
  proposalRows,
  totals,
  paginationOf,
} from "../src/pages/increment/probationFields.js";
test("probation proposal rows preserve decimal and zero amounts with proposed designation", () => {
  const rows = proposalRows(
    [
      { id: 1, joiningSalary: 10000 },
      { id: 2, joiningSalary: 0 },
    ],
    {
      1: { incrementProposal: "1000.75", proposedDesignation: "Officer" },
      2: { incrementProposal: "0" },
    }
  );
  assert.equal(rows[0].totalSalaryInput, 11000.75);
  assert.equal(rows[0].proposedDesignationInput, "Officer");
  assert.equal(rows[1].incrementProposalInput, 0);
  assert.deepEqual(totals(rows), {
    joining: 10000,
    proposal: 1000.75,
    salary: 11000.75,
  });
});
test("legacy print proposal values are preserved and invalid negatives cannot lower salaries", () => {
  assert.equal(
    proposalRows(
      [
        {
          id: 1,
          joiningSalary: 10000,
          incrementProposalInput: 500,
          proposedDesignationInput: "Officer",
        },
      ],
      {}
    )[0].totalSalaryInput,
    10500
  );
  assert.equal(
    proposalRows([{ id: 1, joiningSalary: 10000 }], {
      1: { incrementProposal: -500 },
    })[0].totalSalaryInput,
    10000
  );
});
test("pagination supports API metadata and totalCount fallback", () => {
  assert.deepEqual(
    paginationOf(
      { pagination: { total: 125, current_page: 2, per_page: 100 } },
      50,
      1
    ),
    { total: 125, page: 2, limit: 100 }
  );
  assert.deepEqual(paginationOf({ totalCount: 125 }, 50, 2), {
    total: 125,
    page: 2,
    limit: 50,
  });
});
