import React from "react";
import GlobalDeleteConfirmation from "@/components/ui/GlobalDeleteConfirmation";
import EmployeeService from "@/services/EmployeeService";
const deleteEmployee = (id) => new EmployeeService().delete(id);
export default function DeleteEmployeeDialog(props) {
  return (
    <GlobalDeleteConfirmation
      {...props}
      name={props.name || "this employee"}
      title="Delete employee"
      onDelete={deleteEmployee}
    />
  );
}
