import React, {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { toast } from "react-toastify";
import { useSelector } from "react-redux";
import { motion, useReducedMotion } from "framer-motion";
import GlobalFilters from "@/components/ui/GlobalFilters";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Icon from "@/components/ui/Icon";
import Modal from "@/components/ui/Modal";
import Renderer from "@/components/ui/authorization/Renderer";
import AuthorizationService from "@/services/AuthorizationService";
import permissions from "@/constant/permissions";
import UserActivityService from "@/services/UserActivityService";
import UserService from "@/services/UserService";
import DeleteUserActivity from "@/components/encaps/user-activity/DeleteUserActivity";
import { userName, pdfColumns } from "./activityFields";
import "../circular/CircularIndex.css";
import "../employees/css/Employees.css";
import "./UserActivity.css";

const emptyFilters = () => ({ user: "", module: "" });
const moduleDetails = (row) =>
  row?.module_details && typeof row.module_details === "object"
    ? row.module_details
    : null;
const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));

function DetailsContent({ row }) {
  const details = moduleDetails(row);
  if (!details)
    return (
      <p className="user-activity-detail-empty">
        No module details were recorded for this activity.
      </p>
    );
  const before =
    details.before && typeof details.before === "object"
      ? details.before
      : null;
  const after =
    details.after && typeof details.after === "object" ? details.after : null;
  if (before || after) {
    const keys = [
      ...new Set([...Object.keys(before || {}), ...Object.keys(after || {})]),
    ];
    return (
      <div className="user-activity-diff">
        <div className="user-activity-diff-heading">
          <span>Field</span>
          <span>Before</span>
          <span>After</span>
        </div>
        {keys.map((key) => {
          const oldValue = before?.[key];
          const newValue = after?.[key];
          const changed = JSON.stringify(oldValue) !== JSON.stringify(newValue);
          return (
            <div
              className={`user-activity-diff-row${changed ? " is-changed" : ""}`}
              key={key}
            >
              <strong>{key}</strong>
              <span>{oldValue == null ? "—" : String(oldValue)}</span>
              <span>{newValue == null ? "—" : String(newValue)}</span>
            </div>
          );
        })}
      </div>
    );
  }
  return (
    <div className="user-activity-created-data">
      {Object.entries(details).map(([key, value]) => (
        <div key={key}>
          <strong>{key}</strong>
          <span>
            {value == null
              ? "—"
              : typeof value === "object"
                ? JSON.stringify(value)
                : String(value)}
          </span>
        </div>
      ))}
    </div>
  );
}

function ActivityDetails({ row, onView }) {
  const hasDetails = Boolean(moduleDetails(row));
  if (!hasDetails) return <span className="user-activity-no-details">—</span>;
  return (
    <button
      type="button"
      className="user-activity-view-details"
      onClick={() => onView(row)}
    >
      <Icon icon="heroicons:eye" />
      View details
    </button>
  );
}

export default function UserActivityIndex() {
  const [filters, setFilters] = useState(emptyFilters);
  const [query, setQuery] = useState(emptyFilters);
  const [activities, setActivities] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState(null);
  const [print, setPrint] = useState(false);
  const reduced = useReducedMotion();
  const { user } = useSelector((state) => state.auth);
  const authorization = new AuthorizationService(user || null);
  const can = (permission) =>
    authorization.canRender([permission], user?.permissions || []);
  const refresh = useCallback(() => setRetry((value) => value + 1), []);

  useEffect(() => {
    let active = true;
    new UserService()
      .options()
      .then((options) => {
        if (active) setUsers(options || []);
      })
      .catch(() => {
        if (active) toast.error("Unable to load user filter options.");
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    new UserActivityService()
      .getAll(query.user, query.userLabel, query.module)
      .then((data) => {
        if (active) setActivities(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (active) {
          setError("Unable to load user activity. Please retry.");
          toast.error("Failed to load user activity.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [query, retry]);

  const columns = useMemo(
    () => [
      { name: "ID", width: "80px", sortable: true, selector: (row) => row.id },
      {
        name: "User",
        minWidth: "190px",
        sortable: true,
        selector: userName,
        cell: (row) => (
          <div className="user-activity-user">
            <span>{userName(row).trim().charAt(0).toUpperCase()}</span>
            <div>
              <strong>{userName(row)}</strong>
              <small>User ID · {row.user_id ?? "—"}</small>
            </div>
          </div>
        ),
      },
      {
        name: "Module",
        minWidth: "155px",
        sortable: true,
        selector: (row) => row.module_name || "—",
        cell: (row) => (
          <span className="user-activity-module">{row.module_name || "—"}</span>
        ),
      },
      {
        name: "Activity message",
        minWidth: "260px",
        selector: (row) => row.message || "—",
        cell: (row) => (
          <span className="user-activity-message" title={row.message || ""}>
            {row.message || "—"}
          </span>
        ),
      },
      {
        name: "Module details",
        width: "145px",
        cell: (row) => (
          <ActivityDetails row={row} onView={setSelectedActivity} />
        ),
      },
      {
        name: "Created",
        minWidth: "170px",
        sortable: true,
        selector: (row) => row.created_at || "—",
      },
      {
        name: "Updated",
        minWidth: "170px",
        sortable: true,
        selector: (row) => row.updated_at || "—",
      },
    ],
    []
  );

  const csv = activities.map((row) => ({
    ID: row.id,
    "User ID": row.user_id,
    "User name": userName(row),
    Module: row.module_name,
    Message: row.message,
    "Created at": row.created_at,
    "Updated at": row.updated_at,
  }));
  const printFilters = [
    ...(query.userLabel ? [{ label: "User", value: query.userLabel }] : []),
    ...(query.module ? [{ label: "Module", value: query.module }] : []),
  ];
  const fields = [
    {
      key: "user",
      label: "User",
      type: "select",
      value: filters.user,
      onChange: (value) => {
        setFilters((current) => ({ ...current, user: value }));
        setPrint(false);
      },
      options: users,
      placeholder: "All users",
    },
    {
      key: "module",
      label: "Module name",
      type: "text",
      value: filters.module,
      onChange: (value) => {
        setFilters((current) => ({ ...current, module: value }));
        setPrint(false);
      },
      placeholder: "Search module name",
    },
  ];
  const applyFilters = () => {
    const selectedUser = users.find(
      (option) => String(option.value) === String(filters.user)
    );
    setQuery({ ...filters, userLabel: selectedUser?.label || "" });
    setPrint(false);
  };
  const resetFilters = () => {
    const clean = emptyFilters();
    setFilters(clean);
    setQuery(clean);
    setPrint(false);
  };
  const clearActivities = async () => {
    try {
      const result = await new UserActivityService().deleteAll();
      if (result?.message === "All User Activity Deleted Successfully!") {
        toast.success("All user activities have been deleted.");
        refresh();
      } else
        toast.error(result?.message || "Unable to delete user activities.");
    } catch {
      toast.error("Failed to delete user activities.");
    }
  };

  return (
    <div className="employee-list-page user-activity-page">
      <header className="employee-page-heading">
        <div>
          <h1>USER ACTIVITY</h1>
          <p>Review account activity and changes recorded across the system.</p>
        </div>
      </header>
      <GlobalFilters
        title="Find user activity"
        columns={2}
        fields={fields}
        loading={loading}
        onSearch={applyFilters}
        onReset={resetFilters}
        onRefresh={refresh}
        actions={
          <>
            <ExportCSV data={csv} />
            {can(permissions.userActivity.print) && (
              <button
                type="button"
                className="global-filters-link global-filters-print"
                aria-pressed={print}
                onClick={() => setPrint((value) => !value)}
              >
                <Icon icon={print ? "heroicons:x-mark" : "heroicons:printer"} />
                {print ? "Close Print" : "Print Viewer"}
              </button>
            )}
            {can(permissions.userActivity.delete) && (
              <button
                type="button"
                className="global-filters-link user-activity-clear"
                onClick={() => setDeleteOpen(true)}
              >
                <Icon icon="heroicons:trash" />
                Clear activity
              </button>
            )}
          </>
        }
      />
      {error && (
        <div role="alert" className="employee-error">
          {error}
          <button type="button" onClick={refresh} disabled={loading}>
            Retry
          </button>
        </div>
      )}
      <motion.div
        key={`${print ? "print" : "table"}-${query.user}-${query.module}-${retry}`}
        initial={reduced ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduced ? 0 : 0.18 }}
      >
        {print && can(permissions.userActivity.print) ? (
          <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
            <TablePdfViewer
              title="User Activity Report"
              filename="user-activity-report.pdf"
              columns={pdfColumns}
              data={activities}
              totalRows={activities.length}
              summarySections={
                printFilters.length
                  ? [{ title: "Applied filters", fields: printFilters }]
                  : []
              }
            />
          </Suspense>
        ) : (
          <GlobalTable
            title="User Activity Overview"
            description="Recorded user actions, affected modules and timestamps."
            columns={columns}
            data={activities}
            loading={loading}
            rowsPerPageOptions={[30, 50, 100]}
            emptyMessage="No user activity matches these filters."
            summary={
              <div className="user-activity-summary">
                <span>
                  <strong>{activities.length}</strong> Activities
                </span>
                <span>
                  <strong>
                    {
                      new Set(
                        activities.map((row) => row.user_id).filter(Boolean)
                      ).size
                    }
                  </strong>{" "}
                  Users
                </span>
                <span>
                  <strong>
                    {
                      new Set(
                        activities.map((row) => row.module_name).filter(Boolean)
                      ).size
                    }
                  </strong>{" "}
                  Modules
                </span>
              </div>
            }
          />
        )}
      </motion.div>
      <Modal
        title="Activity details"
        activeModal={Boolean(selectedActivity)}
        setActiveModal={() => {}}
        onClose={() => setSelectedActivity(null)}
        hideTrigger
        centered
        className="max-w-3xl user-activity-modal"
      >
        {selectedActivity && (
          <>
            <div className="user-activity-modal-summary">
              <span>{selectedActivity.module_name || "Module"}</span>
              <strong>{userName(selectedActivity)}</strong>
              <small>
                Activity #{selectedActivity.id ?? "—"} ·{" "}
                {selectedActivity.created_at || "Date unavailable"}
              </small>
            </div>
            <DetailsContent row={selectedActivity} />
          </>
        )}
      </Modal>
      {can(permissions.userActivity.delete) && (
        <DeleteUserActivity
          open={deleteOpen}
          setOpen={setDeleteOpen}
          title="Clear user activity"
          label="Clear user activity"
          onConfirm={clearActivities}
          message="This will permanently delete all user activity records. Continue?"
        />
      )}
    </div>
  );
}
