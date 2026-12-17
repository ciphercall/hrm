import React from "react";
import { detailFields } from "../employeeFields";

/** বিস্তারিত সারিটি একই কলাম/field definition ব্যবহার করে দেখায়। */
export default function EmployeeExpandedDetails({ data }) {
  return (
    <div className="employee-expanded">
      <table>
        <thead>
          <tr>
            {detailFields.map((field) => (
              <th key={field.key} style={{ width: field.width }}>
                {field.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            {detailFields.map((field) => (
              <td key={field.key}>{field.value(data) || "—"}</td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
