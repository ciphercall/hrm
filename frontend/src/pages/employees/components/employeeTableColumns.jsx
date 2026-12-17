import React from "react";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import UpdateEmployeeStatus from "@/components/encaps/employees/UpdateEmployeeStatus";
import EmployeeActionMenu from "@/components/encaps/employees/EmployeeActionMenu";
import defaultAvatar from "@/components/ui/defaultAvatar";
import ImagePreview from "@/components/ui/ImagePreview";
import { employeeName, dateLabel, candidateLabel } from "../employeeFields";
import { employeeContent } from "../config/content";

/** তালিকার employee পরিচয়, যোগাযোগ, চাকরি, শিক্ষা ও action columns তৈরি করে। */
export default function employeeTableColumns(refresh) {
  return [
    {
      name: employeeContent.table.employee,
      width: "15%",
      sortable: true,
      selector: employeeName,
      cell: (row) => (
        <div className="employee-identity">
          <ImagePreview
            src={row.image}
            fallback={defaultAvatar(row.gender)}
            label={`${employeeName(row)} ${employeeContent.table.photo}`}
          />
          <div>
            <strong>{employeeName(row)}</strong>
            <small>{row.emp_id || `#${row.id}`}</small>
            <small>
              {employeeContent.table.joined} {dateLabel(row.doj)}
            </small>
            <small>{candidateLabel(row)}</small>
          </div>
        </div>
      ),
    },
    {
      name: employeeContent.table.contact,
      width: "9%",
      cell: (row) => (
        <div className="employee-cell">
          <strong>{row.phone_number || "—"}</strong>
          <small>{row.email || "—"}</small>
          <small>
            {employeeContent.table.office} {row.officeNumber || "—"}
          </small>
        </div>
      ),
    },
    {
      name: employeeContent.table.personalInformation,
      width: "15%",
      cell: (row) => (
        <div className="employee-cell">
          <strong>Gender: {row.gender || "—"}</strong>
          <small>Date of Birth: {dateLabel(row.dob)}</small>
          <small>Blood Group: {row.blood_group || "—"}</small>
          <small>Marital Status: {row.marital_status || "—"}</small>
        </div>
      ),
    },
    {
      name: employeeContent.table.familyInformation,
      width: "13%",
      cell: (row) => (
        <div className="employee-cell">
          <strong>Father’s name: {row.fathersName || "—"}</strong>
          <small>Mother’s name: {row.mothersName || "—"}</small>
          <small>Family number: {row.family_number || "—"}</small>
        </div>
      ),
    },
    {
      name: employeeContent.table.documentsEducation,
      width: "17%",
      cell: (row) => (
        <div className="employee-cell">
          <strong>Education: {row.educationType || "—"}</strong>
          <small>{row.educationalDetails || "—"}</small>
          <strong>NID: {row.nid || "—"}</strong>
          <small>Passport: {row.passport || "—"}</small>
        </div>
      ),
    },
    {
      name: employeeContent.table.addressInformation,
      width: "18%",
      cell: (row) => (
        <div className="employee-cell">
          <strong>Current address: {row.current_address || "—"}</strong>
          <small>Permanent address: {row.permanent_address || "—"}</small>
        </div>
      ),
    },
    {
      name: employeeContent.table.status,
      width: "7%",
      minWidth: "140px",
      cell: (row) => (
        <div
          className="global-table-status"
          data-status={row.status?.trim().toLowerCase()}
        >
          <Renderer
            permissions={[permissions.employee.approved]}
            status={row.status}
          >
            <UpdateEmployeeStatus
              details={row}
              label={row.status}
              onSuccess={refresh}
            />
          </Renderer>
        </div>
      ),
    },
    {
      name: employeeContent.table.actions,
      width: "6%",
      minWidth: "100px",
      cell: (row) => <EmployeeActionMenu row={row} onSuccess={refresh} />,
    },
  ];
}
