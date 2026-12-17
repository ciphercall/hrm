import React from "react";
import usePrintView from "@/hooks/usePrintView";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import Icon from "@/components/ui/Icon";
import { text, employeeName, sectorName } from "./bonusReportFields";
import { money, dateLabel } from "./bonusApplyFields";
import "@/components/ui/BackButton.css";
function Section({ title, fields }) {
  return (
    <section className="employee-detail-section">
      <h2>{title}</h2>
      <dl>
        {fields.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{text(value)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
export default function BonusRecordDetails({ row, onBack }) {
  const { printRef, printView, printFrame } = usePrintView({
    title: `Employee bonus · ${employeeName(row)}`,
    printStyles:
      "@page{size:A4 portrait;margin:8mm}.employee-profile,.employee-detail-section{background:white;color:black;border:1px solid #bbb;break-inside:avoid}.employee-detail-section dt{color:#555}",
  });
  return (
    <div className="employee-details-page">
      <header className="employee-page-heading">
        <h1>BONUS DETAILS</h1>
        <div className="employee-heading-actions">
          <button
            className="employee-button back-arrow-button"
            onClick={onBack}
          >
            <span className="back-arrow-icon">
              <Icon icon="heroicons:arrow-left" />
            </span>
            Back
          </button>
          <Renderer permissions={[permissions.bonus.print]}>
            <button className="employee-button" onClick={printView}>
              Print
            </button>
          </Renderer>
        </div>
      </header>
      <div ref={printRef} className="employee-print-view">
        <section className="employee-profile">
          <span className="employee-eyebrow">BONUS #{row.id}</span>
          <div>
            <h2>{employeeName(row)}</h2>
            <p>
              {text(row.employee?.emp_id)} · {sectorName(row)}
            </p>
          </div>
          <strong>{money(row.amount)}</strong>
        </section>
        <div className="employee-detail-grid">
          <Section
            title="Employee & salary"
            fields={[
              ["Employee", employeeName(row)],
              ["Employee ID", row.employee?.emp_id],
              ["Sector", sectorName(row)],
              ["Gross salary", money(row.gross_salary)],
              ["Basic salary", money(row.basic_salary)],
            ]}
          />
          <Section
            title="Bonus information"
            fields={[
              ["Name", row.bonus_name],
              ["Date", dateLabel(row.bonus_date)],
              ["Category", row.bonus_category],
              ["Type", row.bonus_type],
            ]}
          />
          <Section
            title="Payment"
            fields={[
              ["Bonus amount", money(row.amount)],
              ["Payment method", row.employeeFacility?.paymentMethod],
              ["Employee status", row.employee?.emp_status],
            ]}
          />
          <Section
            title="Approval"
            fields={[
              ["Status", row.status],
              ["Created by", row.crby],
              ["Approved by", row.appby],
            ]}
          />
        </div>
      </div>
      {printFrame}
    </div>
  );
}
