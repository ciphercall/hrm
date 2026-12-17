import React from "react";
import { detailFields } from "../transferFields";

// টেবিল row expand করলে transfer-এর বর্ণনা ও approval তথ্য দেখায়।
export default function TransferExpandedDetails({ data }) {
  return (
    <div className="transfer-expanded">
      {detailFields.map((field) => (
        <div key={field.key}>
          <strong>{field.label}</strong>
          <p>{field.value(data)}</p>
        </div>
      ))}
    </div>
  );
}
