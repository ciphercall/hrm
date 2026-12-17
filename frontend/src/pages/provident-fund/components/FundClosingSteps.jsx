import React from "react";

// Wizard sidebar-এ সম্পন্ন, বর্তমান ও পরবর্তী ধাপের অবস্থা দেখায়।
export default function FundClosingSteps({ groups, step }) {
  return (
    <aside>
      <p className="employee-eyebrow">FUND CLOSING</p>
      {groups.map((group, index) => (
        <div
          key={group.title}
          className={`employee-step ${step === index ? "active" : ""}`}
        >
          <span>{index < step ? "✓" : index + 1}</span>
          <div>
            <strong>{group.title}</strong>
            <small>
              {index < step
                ? "Completed"
                : index === step
                  ? "Current step"
                  : "Up next"}
            </small>
          </div>
        </div>
      ))}
    </aside>
  );
}
