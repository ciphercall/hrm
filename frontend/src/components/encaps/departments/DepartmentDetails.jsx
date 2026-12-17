import React from "react";

const fields = [
  ["Department name", "name"],
  ["Location", "depLocation"],
  ["Status", "status"],
  ["Description", "description"],
];

const DepartmentDetails = ({ details }) => {
  if (!details)
    return (
      <div className="py-8 text-center text-slate-500" role="status">
        Loading department details…
      </div>
    );

  return (
    <section
      className="rounded-xl border border-slate-200 bg-white p-5 text-slate-700 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 sm:p-6"
      aria-label="Department details"
    >
      <header className="mb-5 border-b border-slate-200 pb-4 dark:border-slate-700">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-teal-600 dark:text-teal-300">
          Department details
        </p>
        <h3 className="mt-1 text-xl font-semibold">
          {details.name || "Department"}
        </h3>
      </header>
      <dl className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
        {fields.map(([label, key]) => (
          <div
            key={key}
            className={key === "description" ? "sm:col-span-2" : ""}
          >
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {label}
            </dt>
            <dd
              className={`mt-1 whitespace-pre-wrap break-words text-sm ${key === "status" ? "font-semibold capitalize text-teal-700 dark:text-teal-300" : ""}`}
            >
              {details[key] || "—"}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
};

export default DepartmentDetails;
