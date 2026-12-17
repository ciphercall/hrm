const fields = [
  ["Qualification", (row) => row.qualification],
  ["Age Range", (row) => row.age],
  ["Assign By", (row) => row.employee?.name],
  ["Description", (row) => row.description],
];

export default function CircularExpandedDetails({ data }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {fields.map(([label, value]) => (
        <div key={label}>
          <div className="text-sm text-slate-500 dark:text-slate-400">
            {label}
          </div>
          <div className="text-base text-slate-800 dark:text-slate-200">
            {value(data) ?? "—"}
          </div>
        </div>
      ))}
    </div>
  );
}
