import { Link } from "react-router-dom";
import Icon from "@/components/ui/Icon";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import "../circular/CircularIndex.css";
import "../employees/css/Employees.css";
import "./EmployeeFacility.css";
import { employeeFacilityContent } from "./config/content";
import EmployeeFacilityBulkActions from "./components/EmployeeFacilityBulkActions";
import EmployeeFacilityFilters from "./components/EmployeeFacilityFilters";
import EmployeeFacilityResults from "./components/EmployeeFacilityResults";
import useEmployeeFacilities from "./hooks/useEmployeeFacilities";

/** Employee facility index-এর header, filters, bulk actions ও result view সাজায়। */
export default function EmployeeFacilityIndex() {
  const page = useEmployeeFacilities();

  return (
    <div className="circular-workspace employee-workspace facility-index-workspace">
      <header className="circular-page-heading">
        <div>
          <h1>{employeeFacilityContent.title}</h1>
          <p>{employeeFacilityContent.description}</p>
        </div>
        <Renderer permissions={[permissions.employeeFacility.create]}>
          <Link
            className="global-filters-link global-filters-add"
            to="/employee-facility-create"
          >
            <Icon icon="heroicons:plus" />
            {employeeFacilityContent.add}
          </Link>
        </Renderer>
      </header>

      <EmployeeFacilityFilters
        fields={page.fields}
        rows={page.rows}
        loading={page.loading}
        print={page.print}
        onSearch={page.search}
        onReset={page.resetFilters}
        onRefresh={page.refresh}
        onTogglePrint={() => page.setPrint((current) => !current)}
      />

      {page.choicesError && (
        <div className="employee-error" role="alert">
          {page.choicesError}
          <button
            onClick={() => page.setChoicesRetry((current) => current + 1)}
          >
            {employeeFacilityContent.retryChoices}
          </button>
        </div>
      )}
      {page.error && (
        <div className="employee-error" role="alert">
          {page.error}
          <button onClick={page.refresh} disabled={page.loading}>
            {employeeFacilityContent.retry}
          </button>
        </div>
      )}

      <EmployeeFacilityBulkActions
        selected={page.selected}
        open={page.bulkOpen}
        canApprove={page.canApprove}
        onOpen={page.openBulkUpdate}
        onClear={() => page.setSelected([])}
        onSetOpen={page.setBulkOpen}
        onUpdate={page.updateBulk}
        onSuccess={() => {
          page.setSelected([]);
          page.refresh();
        }}
      />

      <EmployeeFacilityResults
        print={page.print}
        rows={page.rows}
        total={page.total}
        loading={page.loading}
        columns={page.columns}
        query={page.query}
        setQuery={page.setQuery}
      />
    </div>
  );
}
