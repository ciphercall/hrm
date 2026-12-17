import React from "react";
import { money } from "../providentFundFields";

// Current balance, calculated withdrawal, or final review summary displays.
export default function ProvidentFundReview({
  edit,
  info,
  step,
  balances,
  review,
  amounts,
}) {
  return (
    <>
      {!edit && info && step < 2 && (
        <dl className="providentFund-review">
          {balances.map(([label, input]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{input}</dd>
            </div>
          ))}
        </dl>
      )}
      {!edit && step === 1 && (
        <div className="providentFund-withdraw-total">
          Closing total <strong>{money(amounts.total)}</strong> · Profit{" "}
          {money(amounts.profit)}
        </div>
      )}
      {step === 2 && (
        <dl className="providentFund-review">
          {review.map(([label, input]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{input || "—"}</dd>
            </div>
          ))}
        </dl>
      )}
    </>
  );
}
