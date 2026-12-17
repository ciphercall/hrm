import React from "react";

// Confirm করার আগে সময়সীমা, মাসের সংখ্যা ও interest rate print-friendly দেখায়।
export default function FundClosingReview({ printRef, review }) {
  return (
    <div ref={printRef} className="fund-closing-print">
      <h2>Provident Fund Closing Review</h2>
      <dl className="providentFund-review">
        {review.map(([label, input]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{input}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
