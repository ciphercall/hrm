import { employeeFacilityContent } from "../config/content";

/** Form-এর ধাপের নাম ও বর্তমান অগ্রগতির চিহ্ন দেখায়। */
export default function EmployeeFacilityFormSidebar({ activeStep, steps }) {
  const content = employeeFacilityContent.form;

  return (
    <aside>
      <p className="employee-eyebrow">{content.setup}</p>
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
                ? content.completed
                : activeStep === index
                  ? content.current
                  : content.upcoming}
            </small>
          </div>
        </div>
      ))}
      <div className="employee-form-note">{content.note}</div>
    </aside>
  );
}
