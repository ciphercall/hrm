import React from "react";
import dayjs from "dayjs";

const value = (input) =>
  input == null || input === "" ? "—" : String(input);

function Section({ title, fields, row }) {
  return (
    <section className="employee-detail-section">
      <h2>{title}</h2>
      <dl>
        {fields.map(([key, label, format]) => (
          <div key={key}>
            <dt>{label}</dt>
            <dd>{format ? format(row[key]) : value(row[key])}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default function ContractWorkerProfile({ worker }) {
  const joined = worker.joinDate && dayjs(worker.joinDate).isValid()
    ? dayjs(worker.joinDate).format("DD MMM YYYY")
    : "—";

  return (
    <div className="employee-print-view">
      <section className="employee-profile">
        <div>
          <span className="employee-eyebrow">
            {worker.conWorkerId || `#${worker.id}`}
          </span>
          <h2>{value(worker.name)}</h2>
          <p>{value(worker.mobile)} · {value(worker.workerType)}</p>
        </div>
        <div className="contract-worker-profile-meta">
          <span><strong>{joined}</strong><small>Joining date</small></span>
          <span className="employee-status">{value(worker.status)}</span>
        </div>
      </section>

      <div className="employee-detail-grid">
        <Section
          title="Worker & payment"
          row={worker}
          fields={[
            ["conWorkerId", "Worker ID"],
            ["workerType", "Worker type"],
            ["joinDate", "Joining date", (date) => date && dayjs(date).isValid() ? dayjs(date).format("DD MMM YYYY") : "—"],
            ["paymentCycle", "Payment cycle"],
            ["paymentAmount", "Payment amount"],
          ]}
        />
        <Section
          title="Contact & notes"
          row={worker}
          fields={[
            ["mobile", "Mobile"],
            ["address", "Address"],
            ["referBy", "Referred by"],
            ["note", "Note"],
          ]}
        />
        <Section
          title="Status & approval"
          row={worker}
          fields={[
            ["status", "Status"],
            ["crBy", "Created by"],
            ["appBy", "Approved by"],
          ]}
        />
      </div>
    </div>
  );
}
