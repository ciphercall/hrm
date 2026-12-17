import React from "react";
import GlobalStatusUpdate from "@/components/ui/GlobalStatusUpdate";
import EmployeeService from "@/services/EmployeeService";
const options = [
  { label: "Approved", value: "approved" },
  { label: "Declined", value: "declined" },
  { label: "Pending", value: "pending" },
  { label: "Terminated", value: "terminated" },
];
const updateStatus = (id, status) =>
  new EmployeeService().updateStatus(id, status);
export default function UpdateEmployeeStatus(props) {
  return (
    <GlobalStatusUpdate
      {...props}
      title="Employee status update"
      options={options}
      onUpdate={updateStatus}
      recordLabel={(record) =>
        [record.first_name, record.last_name].filter(Boolean).join(" ") ||
        record.emp_id
      }
    />
  );
}
