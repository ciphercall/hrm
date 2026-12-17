import React from "react";

// Increment form-এর তিনটি ধাপ ও প্রতিটি ধাপের অবস্থা দেখায়।
export default function IncrementFormSteps({ groups, step }) {
  return (
    <aside>
      <p className="employee-eyebrow">INCREMENT SETUP</p>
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
      <div className="employee-form-note">
        Employee selection loads the current assignment. New salary equals
        current salary plus increment amount. Status changes require
        confirmation.
      </div>
    </aside>
  );
}
