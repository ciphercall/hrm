import React from "react";

// কোন ধাপে আছে তা দেখায় এবং ধাপগুলোর পরিচয় একইভাবে রাখে।
export default function NoticeFormSteps({ groups, step }) {
  return (
    <aside>
      <p className="employee-eyebrow">NOTICE SETUP</p>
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
        Choose a department and review the notice before saving. Status changes
        require confirmation.
      </div>
    </aside>
  );
}
