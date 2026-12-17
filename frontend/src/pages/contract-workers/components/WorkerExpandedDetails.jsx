import React from "react";
import { workerDetailFields } from "../contractFields";

export default function WorkerExpandedDetails({ data }) {
  return (
    <div className="employee-expanded">
      <table>
        <thead>
          <tr>
            {workerDetailFields.map((field) => (
              <th key={field.key}>{field.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            {workerDetailFields.map((field) => (
              <td key={field.key}>{field.value(data) || "—"}</td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
