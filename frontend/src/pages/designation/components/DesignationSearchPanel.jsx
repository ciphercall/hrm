import GlobalFilters from "@/components/ui/GlobalFilters";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import Icon from "@/components/ui/Icon";
import { statuses, facilityTypes } from "../designationConfig";

// Draft filters-কে controls-এ দেখায়; submit হলে search এবং print actions দেয়।
/** Builds filter controls from draft values; Search applies them in one step. */
function DesignationSearchPanel({
  draft,
  setDraft,
  departments,
  loading,
  rows,
  onSearch,
  onReset,
  onRefresh,
  print,
  setPrint,
}) {
  const fields = [
    {
      key: "name",
      label: "Designation name",
      placeholder: "Search designation",
      type: "text",
    },
    {
      key: "departmentId",
      label: "Department",
      type: "select",
      placeholder: "All departments",
      options: departments,
    },
    {
      key: "facilityType",
      label: "Facility type",
      type: "select",
      placeholder: "All facility types",
      options: facilityTypes,
    },
    {
      key: "status",
      label: "Status",
      type: "select",
      placeholder: "All statuses",
      options: statuses,
    },
  ].map((field) => ({
    ...field,
    value: draft[field.key],
    onChange: (value) =>
      setDraft((current) => ({ ...current, [field.key]: value })),
  }));

  const csvRows = rows.map((row) => ({
    ID: row.id,
    Designation: row.name,
    Department: row.department?.name,
    "Leave days": row.leaveCount,
    "Facility type": row.facilityType,
    Description: row.description,
    Status: row.status,
  }));

  return (
    <GlobalFilters
      title="Find designations"
      columns={4}
      fields={fields}
      loading={loading}
      onSearch={onSearch}
      onReset={onReset}
      onRefresh={onRefresh}
      actions={
        <>
          <ExportCSV data={csvRows} />
          <Renderer permissions={[permissions.designation.print]}>
            <button
              type="button"
              className="global-filters-link global-filters-print"
              onClick={() => setPrint((value) => !value)}
              disabled={loading}
            >
              <Icon icon="heroicons:printer" />
              {print ? "Close Print" : "Print Viewer"}
            </button>
          </Renderer>
        </>
      }
    />
  );
}

export default DesignationSearchPanel;
