import GlobalFilters from "@/components/ui/GlobalFilters";

// Sector/employee/date filter এবং reload/search action দেখাই।
export default function IndividualMealFilters({ model }) {
  const fields = [
    {
      key: "sectorId",
      label: "Sector",
      type: "select",
      options: model.sectors,
    },
    {
      key: "employeeId",
      label: "Employee",
      type: "select",
      options: model.employees,
    },
    { key: "startDate", label: "From date", type: "date" },
    { key: "endDate", label: "To date", type: "date" },
  ].map((field) => ({
    ...field,
    value: model.draft[field.key],
    onChange: (value) => {
      if (!model.running.current)
        model.setDraft((old) => ({ ...old, [field.key]: value }));
    },
  }));
  return (
    <GlobalFilters
      title="Find meals to update"
      columns={4}
      fields={fields}
      loading={model.loading || model.saving}
      onSearch={model.search}
      onReset={model.reset}
      onRefresh={() => {
        if (!model.running.current) void model.search();
      }}
    />
  );
}
