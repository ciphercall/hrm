// Wizard-এর বর্তমান, সম্পন্ন ও পরবর্তী ধাপগুলো দেখায়।
import { steps } from "../leaveFormConfig";
/** Shows current, completed, and upcoming steps in the leave setup flow. */
function LeaveSetupSidebar({ activeStep }) {
  return (
    <aside>
      <p className="employee-eyebrow">LEAVE SETUP</p>
      {steps.map((title, index) => (
        <div
          key={title}
          className={`employee-step ${index === activeStep ? "active" : ""}`}
        >
          <span>{index < activeStep ? "✓" : index + 1}</span>
          <div>
            <strong>{title}</strong>
            <small>
              {index < activeStep
                ? "Completed"
                : index === activeStep
                  ? "Current step"
                  : "Up next"}
            </small>
          </div>
        </div>
      ))}
    </aside>
  );
}

export default LeaveSetupSidebar;
