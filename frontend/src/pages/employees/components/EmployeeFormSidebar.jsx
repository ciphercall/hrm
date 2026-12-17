import { employeeContent } from "../config/content";

/** Form-এর ধাপগুলো দেখায়, যাতে কর্মী তৈরির অগ্রগতি বোঝা যায়। */
export default function EmployeeFormSidebar({ activeStep, steps }) {
  const { form } = employeeContent;

  return (
    <aside>
      <p className="employee-eyebrow">{form.profileSetup}</p>
      {steps.map((step, index) => (
        <div
          key={step.title}
          className={`employee-step ${activeStep === index ? "active" : ""}`}
        >
          <span>{index < activeStep ? "✓" : index + 1}</span>
          <div>
            <strong>{step.title}</strong>
            <small>
              {index < activeStep
                ? "Completed"
                : activeStep === index
                  ? "Current step"
                  : "Up next"}
            </small>
          </div>
        </div>
      ))}
      <div className="employee-form-note">{form.formNote}</div>
    </aside>
  );
}
