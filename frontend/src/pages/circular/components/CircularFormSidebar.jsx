import Icon from "@/components/ui/Icon";

// বর্তমান ধাপ, সম্পন্ন ধাপ ও campaign-এর সংক্ষিপ্ত তথ্য দেখায়।
const CircularFormSidebar = ({
  steps,
  stepNumber,
  cName,
  vacancy,
  campaignType,
  jobType,
}) => (
  <aside className="circular-create-sidebar">
    <nav aria-label="Circular creation steps">
      <ol className="circular-create-steps">
        {steps.map((item, index) => (
          <li
            key={item.id}
            className={`${index === stepNumber ? "is-current" : ""} ${index < stepNumber ? "is-complete" : ""}`}
            aria-current={index === stepNumber ? "step" : undefined}
          >
            <span className="circular-create-step-icon">
              <Icon icon={index < stepNumber ? "heroicons:check" : item.icon} />
            </span>
            <div>
              <span className="circular-create-step-number">
                STEP {item.id}
              </span>
              <strong>{item.title}</strong>
              <p>{item.description}</p>
            </div>
          </li>
        ))}
      </ol>
    </nav>
    <div className="circular-create-summary">
      <h3>Campaign overview</h3>
      <dl>
        <div>
          <dt>Circular</dt>
          <dd>{cName || "Not added yet"}</dd>
        </div>
        <div>
          <dt>Openings</dt>
          <dd>{vacancy || "—"}</dd>
        </div>
        <div>
          <dt>Campaign</dt>
          <dd>{campaignType || "—"}</dd>
        </div>
        <div>
          <dt>Job type</dt>
          <dd>{jobType || "—"}</dd>
        </div>
      </dl>
    </div>
  </aside>
);

export default CircularFormSidebar;
