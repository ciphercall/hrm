import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import Renderer from "@/components/ui/authorization/Renderer";
import GlobalStatusUpdate from "@/components/ui/GlobalStatusUpdate";
import DesignationService from "@/services/DesignationService";
import permissions from "@/constant/permissions";
import DesignationActions from "./DesignationActions";
import { statuses, text, designationName } from "../designationConfig";

// Designation records, status controls, actions ও summary table-এ দেখায়।
/** Renders the interactive designation table and its existing record summaries. */
function DesignationOverviewTable({ rows, loading, onRefresh, query }) {
  const columns = [
    {
      name: "Designation",
      minWidth: "220px",
      sortable: true,
      selector: (row) => row.name,
      cell: (row) => (
        <div className="designation-name-cell">
          <strong>{designationName(row)}</strong>
          <p>#{row.id}</p>
        </div>
      ),
    },
    {
      name: "Department",
      minWidth: "180px",
      sortable: true,
      selector: (row) => row.department?.name || "—",
    },
    {
      name: "Leave days",
      width: "125px",
      sortable: true,
      selector: (row) => row.leaveCount ?? "—",
    },
    {
      name: "Facility type",
      width: "160px",
      sortable: true,
      selector: (row) => row.facilityType || "—",
    },
    {
      name: "Description",
      minWidth: "230px",
      selector: (row) => row.description || "—",
      cell: (row) => (
        <span className="designation-description-cell">
          {text(row.description)}
        </span>
      ),
    },
    {
      name: "Status",
      width: "160px",
      cell: (row) => (
        <div
          className="global-table-status"
          data-status={String(row.status || "").toLowerCase()}
        >
          <Renderer
            permissions={[permissions.designation.approved]}
            status={row.status}
          >
            <GlobalStatusUpdate
              details={row}
              options={statuses}
              title="Update designation status"
              recordLabel={designationName(row)}
              onUpdate={(id, status) =>
                new DesignationService().updateStatus(id, status)
              }
              onSuccess={onRefresh}
              label={row.status}
            />
          </Renderer>
        </div>
      ),
    },
    {
      name: "Actions",
      width: "90px",
      cell: (row) => <DesignationActions row={row} onSuccess={onRefresh} />,
    },
  ];

  const summary = (
    <>
      <span>
        <strong>{rows.length}</strong> Designations
      </span>
      <span>
        <strong>
          {
            rows.filter(
              (row) => String(row.status).toLowerCase() === "approved"
            ).length
          }
        </strong>{" "}
        Approved
      </span>
      <span>
        <strong>
          {rows.reduce((sum, row) => sum + (Number(row.leaveCount) || 0), 0)}
        </strong>{" "}
        Leave days combined
      </span>
    </>
  );

  return (
    <GlobalTable
      key={JSON.stringify(query)}
      title="Designation Overview"
      description="Designation details by department and facility type."
      data={rows}
      columns={columns}
      loading={loading}
      summary={summary}
      emptyMessage="No designations match these filters."
    />
  );
}

export default DesignationOverviewTable;
