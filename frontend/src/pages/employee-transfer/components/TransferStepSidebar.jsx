import React from "react";

// ধাপের অগ্রগতি দেখায়, যাতে ব্যবহারকারী form-এর অবস্থান বুঝতে পারেন।
export default function TransferStepSidebar({ groups, step }) {
  return (
    <aside>
      <p className="employee-eyebrow">TRANSFER SETUP</p>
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
                : step === index
                  ? "Current step"
                  : "Up next"}
            </small>
          </div>
        </div>
      ))}
      <div className="employee-form-note">
        Choose a destination carefully. Status changes require confirmation.
      </div>
    </aside>
  );
}
