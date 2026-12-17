import React from "react";
import BonusInputField from "./BonusInputField";
import {
  categories,
  dateLabel,
  durations,
  money,
  salaries,
  total,
  types,
} from "../bonusApplyFields";

// Active wizard step অনুযায়ী eligibility, calculation বা review fields দেখায়।
export default function BonusStepFields({ model }) {
  const { form, change } = model;
  if (model.step === 0)
    return (
      <>
        {[
          ["sectorId", "Sector", "select", model.sectors],
          ["durationType", "Duration type", "select", durations],
          ["durationValue", "Duration value", "number"],
          ["referenceDate", "Reference date", "date"],
        ].map((field) => (
          <BonusInputField
            key={field[0]}
            form={form}
            change={change}
            loading={model.loading}
            saving={model.saving}
            field={field}
          />
        ))}
      </>
    );
  if (model.step === 1)
    return (
      <>
        {[
          ["bonusName", "Bonus name", "text"],
          ["bonusCategory", "Category", "select", categories],
          ["bonusType", "Bonus type", "select", types],
          ...(form.bonusType === "percentage"
            ? [["salaryType", "Salary basis", "select", salaries]]
            : []),
          [
            "bonusAmount",
            form.bonusType === "percentage"
              ? "Bonus percentage"
              : "Flat bonus amount",
            "number",
          ],
        ].map((field) => (
          <BonusInputField
            key={field[0]}
            form={form}
            change={change}
            loading={model.loading}
            saving={model.saving}
            field={field}
          />
        ))}
      </>
    );
  const sector = model.sectors.find(
    (option) => option.value === form.sectorId
  )?.label;
  return (
    <>
      {[
        ["Sector", sector],
        ["Bonus name", form.bonusName],
        ["Category", form.bonusCategory],
        ["Bonus date", dateLabel(form.referenceDate)],
        ["Type", form.bonusType],
        ["Rate / Amount", form.bonusAmount],
        ["Employees", model.rows.length],
        ["Total bonus", money(total(model.rows))],
      ].map(([label, value]) => (
        <div className="employee-form-field" key={label}>
          <label>{label}</label>
          <p>{value}</p>
        </div>
      ))}
    </>
  );
}
