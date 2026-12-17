import { Fragment } from "react";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import GlobalFilters from "@/components/ui/GlobalFilters";
import Icon from "@/components/ui/Icon";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { detailFields, pdfColumns } from "../facilityFields";
import { employeeFacilityContent } from "../config/content";

/** Search/reset controls, CSV export এবং print toggle-কে একটি filter panel-এ রাখে। */
export default function EmployeeFacilityFilters({
  fields,
  rows,
  loading,
  print,
  onSearch,
  onReset,
  onRefresh,
  onTogglePrint,
}) {
  const exportRows = rows.map((row) =>
    Object.fromEntries([
      ...pdfColumns
        .filter((column) => column.key !== "serialNumber")
        .map((column) => [
          column.label,
          column.lines(row).join(" · "),
        ]),
      ...detailFields.map((field) => [field.label, field.value(row)]),
    ])
  );

  return (
    <GlobalFilters
      title={employeeFacilityContent.filterTitle}
      fields={fields}
      loading={loading}
      onSearch={onSearch}
      onReset={onReset}
      onRefresh={onRefresh}
      actions={
        <Fragment>
          <ExportCSV data={exportRows} />
          <Renderer permissions={[permissions.employeeFacility.print]}>
            <button
              type="button"
              className="global-filters-link global-filters-print"
              aria-pressed={print}
              onClick={onTogglePrint}
            >
              <Icon icon={print ? "heroicons:x-mark" : "heroicons:printer"} />
              {print
                ? employeeFacilityContent.printClose
                : employeeFacilityContent.printOpen}
            </button>
          </Renderer>
        </Fragment>
      }
    />
  );
}
