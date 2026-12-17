import test from "node:test";
import assert from "node:assert/strict";
import {
  assignmentFields,
  relationName,
  pdfColumns,
  transferPayload,
} from "../src/pages/employee-transfer/transferFields.js";

test("assignment fields support flat transfer IDs and nested facility relations", () => {
  assert.deepEqual(
    assignmentFields({
      companyId: 1,
      departmentId: 2,
      designationId: 3,
      sectorId: 4,
      shiftId: 5,
    }),
    {
      companyId: "1",
      departmentId: "2",
      designationId: "3",
      sectorId: "4",
      shiftId: "5",
    }
  );
  assert.deepEqual(
    assignmentFields({
      company: { id: 1 },
      designation: { id: 3, department: { id: 2 } },
      sector: { id: 4 },
      shift: { id: 5 },
    }),
    {
      companyId: "1",
      departmentId: "2",
      designationId: "3",
      sectorId: "4",
      shiftId: "5",
    }
  );
  assert.equal(assignmentFields({ shiftId: 0 }).shiftId, "0");
});

test("print uses the actual shift and supports flat and nested names", () => {
  const column = pdfColumns.find((column) => column.key === "location");
  const shift = pdfColumns.find((column) => column.key === "shift");
  assert.deepEqual(column.lines({ sectorName: "Farm", shiftName: "Night" }), [
    "Farm",
  ]);
  assert.deepEqual(shift.lines({ sectorName: "Farm", shiftName: "Night" }), [
    "Night",
  ]);
  assert.deepEqual(
    column.lines({ sector: { name: "Office" }, shift: { shiftName: "Day" } }),
    ["Office"]
  );
  assert.deepEqual(
    shift.lines({ sector: { name: "Office" }, shift: { shiftName: "Day" } }),
    ["Day"]
  );
  assert.equal(relationName({ companyName: "Company" }, "company"), "Company");
});

test("updates retain destination, status and approval fields exactly once", () => {
  const payload = transferPayload(
    {
      employeeId: 8,
      shiftId: 5,
      status: "approved",
      crBy: "Admin",
      appBy: "Reviewer",
    },
    true
  );
  assert.equal(payload.get("_method"), "PATCH");
  assert.equal(payload.getAll("shiftId").length, 1);
  assert.equal(payload.get("shiftId"), "5");
  assert.equal(payload.get("status"), "approved");
  assert.equal(payload.get("appBy"), "Reviewer");
  assert.equal(transferPayload({}).has("_method"), false);
});
