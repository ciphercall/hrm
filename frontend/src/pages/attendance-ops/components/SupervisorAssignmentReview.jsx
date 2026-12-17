// submit-এর আগে sector, leader, subordinate এবং note-কে review list-এ সাজায়।
export default function SupervisorAssignmentReview({
  sectorOptions,
  people,
  form,
  selected,
}) {
  return (
    <dl className="supervisor-review">
      {[
        [
          "Sector",
          sectorOptions.find((option) => option.value === form.sectorId)?.label,
        ],
        [
          "Team leader",
          people.find((option) => option.value === form.leaderEmployeeId)
            ?.label,
        ],
        [
          "Subordinates",
          people
            .filter((option) => selected.has(option.value))
            .map((option) => option.label)
            .join(", "),
        ],
        ["Note", form.note || "—"],
      ].map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
