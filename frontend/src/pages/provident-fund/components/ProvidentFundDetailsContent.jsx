import React from "react";
import {
  employeeName,
  monthLabel,
  personName,
  money,
  value,
  dateLabel,
} from "../providentFundFields";

// Details-এর একটি group-এর label/value জোড়া দেখায়।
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

// Provident fund-এর পূর্ণ তথ্যকে profile এবং সম্পর্কিত section-এ দেখায়।
export default function ProvidentFundDetailsContent({ row }) {
  return (
    <>
      <section className="employee-profile">
        <span className="employee-eyebrow">FUND #{row.id}</span>
        <div>
          <h2>{employeeName(row)}</h2>
          <p>
            {value(row.employee?.emp_id)} · {monthLabel(row.month)}
          </p>
        </div>
        <span className="employee-status">{value(row.status)}</span>
      </section>
      <div className="employee-detail-grid">
        <Section
          title="Opening & contribution"
          fields={[
            ["Opening balance", money(row.openingBalance)],
            ["Opening interest", money(row.openingBalanceInterest)],
            ["Monthly amount", money(row.monthlyPfAmount)],
            [
              "Monthly interest",
              money(row.monthlyPfInetrest ?? row.monthlyPfInterest),
            ],
            ["Total base amount", money(row.pfAmountTotal)],
            ["Total interest", money(row.pfInterestTotal)],
          ]}
        />
        <Section
          title="Closing balance"
          fields={[
            ["Closing balance", money(row.closingBalance)],
            ["Closing profit", money(row.closingBalanceProfit)],
            ["Closing total", money(row.closingBalanceWithProfit)],
          ]}
        />
        <Section
          title="Schedule & salary basis"
          fields={[
            ["Added date", dateLabel(row.addDate)],
            ["Withdrawal date", dateLabel(row.wdrDate)],
            ["Joining date", dateLabel(row.doj)],
            ["Fund start date", dateLabel(row.startDate)],
            ["Basic salary", money(row.basicSalary)],
            ["Gross salary", money(row.grossSalary)],
            [
              "PF percentage",
              row.percentPf == null ? "—" : `${row.percentPf}%`,
            ],
          ]}
        />
        <Section
          title="Approval information"
          fields={[
            ["Created by", personName(row.crBy)],
            ["Approved by", personName(row.appBy)],
            ["Status", row.status],
          ]}
        />
      </div>
    </>
  );
}
