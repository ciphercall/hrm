import React from "react";
import { getInputPlaceholder } from "@/components/ui/inputPlaceholder";

// Active step অনুযায়ী period input বা interest input দেখায়।
export default function FundClosingFields({ form, range, change, retryRange }) {
  return (
    <div className="employee-form-fields">
      <div className="employee-form-field">
        <label htmlFor="fund-close-from">From month *</label>
        <input
          id="fund-close-from"
          type="month"
          required
          value={form.fromMonth}
          max={form.toMonth || undefined}
          onChange={(event) => change("fromMonth", event.target.value)}
        />
      </div>
      <div className="employee-form-field">
        <label htmlFor="fund-close-to">To month *</label>
        <input
          id="fund-close-to"
          type="month"
          required
          value={form.toMonth}
          min={form.fromMonth || undefined}
          onChange={(event) => change("toMonth", event.target.value)}
        />
      </div>
      <div className="employee-form-field">
        <p>
          Available range: {range?.start || "—"} → {range?.end || "—"}
        </p>
        <button type="button" className="employee-button" onClick={retryRange}>
          Refresh range
        </button>
      </div>
      <div className="employee-form-field">
        <label htmlFor="fund-close-rate">Interest rate (%) *</label>
        <input
          placeholder={getInputPlaceholder({
            label: "Interest rate (%) *",
            id: "fund-close-rate",
            type: "number",
          })}
          id="fund-close-rate"
          type="number"
          min="0"
          step="0.01"
          required
          value={form.interestRate}
          onChange={(event) => change("interestRate", event.target.value)}
        />
      </div>
    </div>
  );
}
