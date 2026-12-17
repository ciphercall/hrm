import React from "react";
import dayjs from "dayjs";
import WorkerActivity from "@/components/encaps/worker-payments/WorkerActivity";
import WorkerActivityDetails from "@/components/encaps/worker-payments/WorkerActivityDetails";

export const value = (input) =>
  input == null || input === "" ? "—" : String(input);
export const money = (input) =>
  input == null || input === ""
    ? "—"
    : Number(input).toLocaleString("en-US", { maximumFractionDigits: 2 });
const dateLabel = (input) =>
  input && dayjs(input).isValid() ? dayjs(input).format("DD MMM YYYY") : "—";
const amountFields = [
  ["amount", "Amount", "totalPayment"],
  ["mealAmount", "Meal cost", "totalMealCost"],
  ["othersPayable", "Other payable", "totalOthersPayable"],
  ["othersReceivable", "Other receivable", "totalOthersReceivable"],
  ["netPayable", "Net payable", "totalNetPayable"],
];
function Section({ title, fields }) {
  return (
    <section className="employee-detail-section">
      <h2>{title}</h2>
      <dl>
        {fields.map(([label, input]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value(input)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default function ContractualPaymentRecordView({ record }) {
  const rows = Array.isArray(record.details) ? record.details : [];
  const total = (key) =>
    rows.reduce((sum, row) => sum + (Number(row[key]) || 0), 0);
  return (
    <div className="contractual-payment-record">
      <section className="employee-profile">
        <span className="employee-eyebrow">PAYMENT #{record.id}</span>
        <div>
          <h2>Contractual payment</h2>
          <p>
            {dateLabel(record.workStartDate)} – {dateLabel(record.workEndDate)}
          </p>
        </div>
        <span className="employee-status">{value(record.status)}</span>
      </section>
      <div className="employee-detail-grid">
        <Section
          title="Payment & work period"
          fields={[
            [
              "Sectors",
              record.sectors
                ?.map((sector) => sector.name)
                .filter(Boolean)
                .join(", "),
            ],
            ["Billing date", dateLabel(record.billingDate)],
            ["From date", dateLabel(record.workStartDate)],
            ["To date", dateLabel(record.workEndDate)],
            ["Workers", rows.length],
            ["Total working days", total("workingDays")],
          ]}
        />
        <Section
          title="Payment totals"
          fields={amountFields.map(([key, label, totalKey]) => [
            label,
            money(record[totalKey] ?? total(key)),
          ])}
        />
      </div>
      <section className="employee-detail-section contractual-payment-workers">
        <h2>
          Worker payments <span>{rows.length}</span>
        </h2>
        <div className="contractual-payment-scroll">
          <table>
            <colgroup>
              <col style={{ width: "4%" }} />
              <col style={{ width: "23%" }} />
              <col style={{ width: "12%" }} />
              <col style={{ width: "7%" }} />
              <col style={{ width: "9%" }} />
              {amountFields.map(([key]) => (
                <col key={key} style={{ width: "9%" }} />
              ))}
              <col
                className="payment-print-signature"
                style={{ width: "9%" }}
              />
            </colgroup>
            <thead>
              <tr>
                <th>SN</th>
                <th>Worker</th>
                <th>Worker type</th>
                <th>Work days</th>
                <th>Daily rate</th>
                {amountFields.map(([key, label]) => (
                  <th key={key}>{label}</th>
                ))}
                <th className="payment-print-signature">Signature</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={row.id ?? index}>
                  <td>{index + 1}</td>
                  <td>
                    <WorkerActivity
                      worker={`${value(row.worker?.name)} (${value(row.worker?.conWorkerId)})`}
                    >
                      <WorkerActivityDetails activity={null} />
                    </WorkerActivity>
                    <small>{value(row.worker?.mobile)}</small>
                  </td>
                  <td>{value(row.worker?.workerType)}</td>
                  <td>{value(row.workingDays)}</td>
                  <td>{money(row.worker?.paymentAmount)}</td>
                  {amountFields.map(([key]) => (
                    <td key={key}>{money(row[key])}</td>
                  ))}
                  <td className="payment-print-signature" />
                </tr>
              ))}
              {!rows.length && (
                <tr>
                  <td colSpan={10}>No worker payment records found.</td>
                </tr>
              )}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={3}>Total</td>
                <td>{total("workingDays")}</td>
                <td />
                {amountFields.map(([key]) => (
                  <td key={key}>{money(total(key))}</td>
                ))}
                <td className="payment-print-signature" />
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </div>
  );
}
