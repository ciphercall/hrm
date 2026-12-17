const groups = [
  {
    title: "Sector & team leader",
    description: "Choose the sector and team leader.",
  },
  {
    title: "Subordinates & note",
    description: "Select one or more unassigned employees.",
  },
  {
    title: "Review & save",
    description: "Review the reporting line before creating assignments.",
  },
];

// বর্তমান ধাপ, completed ধাপ ও পরের ধাপের label sidebar-এ দেখায়।
export default function SupervisorAssignmentSteps({ step }) {
  return (
    <aside>
      <p className="employee-eyebrow">SUPERVISOR SETUP</p>
      {groups.map((group, index) => (
        <div
          key={group.title}
          className={`employee-step ${index === step ? "active" : ""}`}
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
        Only employees in the chosen sector can be selected. Assigned
        subordinates are excluded.
      </div>
    </aside>
  );
}

export { groups as supervisorAssignmentSteps };
