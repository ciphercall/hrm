import React from "react";
import { relationName, value } from "../transferFields";

// নির্বাচিত কর্মীর বর্তমান facility assignment ও load/error অবস্থা দেখায়।
export default function TransferCurrentAssignment({
  facility,
  employeeId,
  onRetry,
}) {
  return (
    <section className="transfer-current">
      <h3>Current assignment</h3>
      {facility.loading || facility.employeeId !== employeeId ? (
        <p role="status">Loading current assignment…</p>
      ) : facility.error ? (
        <div role="alert">
          {facility.error}
          <button type="button" className="employee-button" onClick={onRetry}>
            Retry assignment
          </button>
        </div>
      ) : facility.row ? (
        <dl>
          {["company", "department", "designation", "sector", "shift"].map(
            (key) => (
              <div key={key}>
                <dt>{key[0].toUpperCase() + key.slice(1)}</dt>
                <dd>{value(relationName(facility.row, key))}</dd>
              </div>
            )
          )}
        </dl>
      ) : (
        <p>No current assignment found. Enter the destination manually.</p>
      )}
    </section>
  );
}
