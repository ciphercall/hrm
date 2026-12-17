import React, { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import { defaults } from "./guestFields";
import useGuestRows from "./hooks/useGuestRows";
import useGuestColumns from "./components/GuestIndexColumns";
import GuestIndexControls from "./components/GuestIndexControls";
import GuestIndexResults from "./components/GuestIndexResults";
import "../circular/CircularIndex.css";
import "../employees/css/Employees.css";
import "./Guest.css";

// Guest list-এর applied filters, row actions, print এবং refresh state পরিচালনা করে।
export default function GuestIndex({ initialPrint = false, initialFilters }) {
  const [filters, setFilters] = useState(() => initialFilters || defaults());
  const [query, setQuery] = useState(() => initialFilters || defaults());
  const [print, setPrint] = useState(initialPrint);
  const { rows, loading, error, setError, refresh } = useGuestRows(query);
  const refreshRows = useCallback(() => refresh(), [refresh]);
  const columns = useGuestColumns(refreshRows);
  return (
    <div className="circular-workspace employee-workspace guest-workspace">
      <header className="circular-page-heading">
        <div>
          <h1>GUESTS</h1>
          <p>Manage guest visits, sectors, meals and approval information.</p>
        </div>
        <Renderer permissions={[permissions.guest.create]}>
          <Link className="employee-button primary" to="/guest-create">
            <Icon icon="heroicons:plus" />
            Add Guest
          </Link>
        </Renderer>
      </header>
      <GuestIndexControls
        filters={filters}
        setFilters={setFilters}
        query={query}
        setQuery={setQuery}
        rows={rows}
        loading={loading}
        print={print}
        setPrint={setPrint}
        refresh={refreshRows}
        setError={setError}
      />
      {error && (
        <div className="employee-error" role="alert">
          {error}
          <button type="button" onClick={refreshRows} disabled={loading}>
            Retry
          </button>
        </div>
      )}
      <GuestIndexResults
        print={print}
        rows={rows}
        columns={columns}
        loading={loading}
        query={query}
      />
    </div>
  );
}
