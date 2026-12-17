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
import Renderer from "@/components/ui/authorization/Renderer";
import AuthorizationService from "@/services/AuthorizationService";
import permissions from "@/constant/permissions";
import LogActivityService from "@/services/LogActivityService";
import UserService from "@/services/UserService";
import DeleteLogActivity from "@/components/encaps/log-activity/DeleteLogActivity";
import { logPdfColumns, logUserName } from "./logActivityFields";
import "../circular/CircularIndex.css";
import "../employees/css/Employees.css";
import "./LogActivity.css";

const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));
const emptyFilters = () => ({ user: "", userLabel: "" });

export default function LogActivityIndex() {
  const [filters, setFilters] = useState(emptyFilters);
  const [query, setQuery] = useState(emptyFilters);
  const [activities, setActivities] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [deleteOpen, setDeleteOpen] = useState(false);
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
    new LogActivityService()
      .getAll(query.user, query.userLabel)
      .then((rows) => {
        if (active) setActivities(Array.isArray(rows) ? rows : []);
      })
      .catch(() => {
        if (active) {
          setError("Unable to load log activity. Please retry.");
          toast.error("Failed to load log activity.");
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
      { name: "ID", width: "78px", sortable: true, selector: (row) => row.id },
      {
        name: "User",
        minWidth: "185px",
        sortable: true,
        selector: logUserName,
        cell: (row) => (
          <div className="log-activity-user">
            <strong>{logUserName(row)}</strong>
            <small>User ID · {row.user_id ?? "—"}</small>
          </div>
        ),
      },
      {
        name: "Subject",
        minWidth: "190px",
        sortable: true,
        selector: (row) => row.subject || "—",
        cell: (row) => (
          <span className="log-activity-clamp" title={row.subject || ""}>
            {row.subject || "—"}
          </span>
        ),
      },
      {
        name: "Request URL",
        minWidth: "260px",
        selector: (row) => row.url || "—",
        cell: (row) => (
          <span className="log-activity-clamp" title={row.url || ""}>
            {row.url || "—"}
          </span>
        ),
      },
      {
        name: "Method / IP",
        minWidth: "145px",
        cell: (row) => (
          <div className="log-activity-user">
            <span className="log-activity-method">{row.method || "—"}</span>
            <small>{row.ip || "IP unavailable"}</small>
          </div>
        ),
      },
      {
        name: "Agent",
        minWidth: "220px",
        selector: (row) => row.agent || "—",
        cell: (row) => (
          <span className="log-activity-clamp" title={row.agent || ""}>
            {row.agent || "—"}
          </span>
        ),
      },
      {
        name: "Created / Updated",
        minWidth: "205px",
        sortable: true,
        selector: (row) => row.created_at || "—",
        cell: (row) => (
          <div className="log-activity-timestamps">
            <span>{row.created_at || "—"}</span>
            <small>Updated · {row.updated_at || "—"}</small>
          </div>
        ),
      },
    ],
    []
  );

  const csv = useMemo(
    () =>
      activities.map((row) => ({
        ID: row.id,
        "User ID": row.user_id,
        "User name": logUserName(row),
        Subject: row.subject,
        URL: row.url,
        Method: row.method,
        IP: row.ip,
        Agent: row.agent,
        "Created at": row.created_at,
        "Updated at": row.updated_at,
      })),
    [activities]
  );
  const printFilters = query.userLabel
    ? [{ label: "User", value: query.userLabel }]
    : [];
  const fields = [
    {
      key: "user",
      label: "User",
      type: "select",
      value: filters.user,
      onChange: (value) => {
        const selected = users.find(
          (option) => String(option.value) === String(value)
        );
        setFilters({ user: value, userLabel: selected?.label || "" });
        setPrint(false);
      },
      options: users,
      placeholder: "All users",
    },
  ];
  const applyFilters = () => {
    setQuery({ ...filters });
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
      const result = await new LogActivityService().deleteAll();
      if (result?.message === "All Log Activity Deleted Successfully!") {
        toast.success("All log activities have been deleted.");
        refresh();
      } else {
        throw new Error(result?.message || "Unable to delete log activities.");
      }
    } catch (err) {
      toast.error("Failed to delete log activities.");
      throw err;
    }
  };

  return (
    <div className="circular-workspace employee-workspace log-activity-page">
      <header className="circular-page-heading">
        <div>
          <h1>LOG ACTIVITY</h1>
          <p>Review system requests and account activity records.</p>
        </div>
      </header>
      <GlobalFilters
        title="Find log activity"
        columns={1}
        fields={fields}
        loading={loading}
        onSearch={applyFilters}
        onReset={resetFilters}
        onRefresh={refresh}
        actions={
          <>
            <ExportCSV data={csv} />
            {can(permissions.logActivity.print) && (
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
            {can(permissions.logActivity.delete) && (
              <DeleteLogActivity
                open={deleteOpen}
                setOpen={setDeleteOpen}
                title="Clear log activity"
                label="Clear all logs"
                labelClass="global-filters-link log-activity-clear"
                onConfirm={clearActivities}
                message="This will permanently delete all log activity records. Continue?"
                centered
              />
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
        key={`${print ? "print" : "table"}-${query.user}-${retry}`}
        initial={reduced ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduced ? 0 : 0.18 }}
      >
        {print && can(permissions.logActivity.print) ? (
          <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
            <TablePdfViewer
              title="Log Activity Report"
              filename="log-activity-report.pdf"
              columns={logPdfColumns}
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
            title="Log Activity Overview"
            description="Recorded users, requested URLs, client details and timestamps."
            columns={columns}
            data={activities}
            loading={loading}
            rowsPerPageOptions={[30, 50, 100]}
            emptyMessage="No log activity matches these filters."
            summary={
              <div className="log-activity-summary">
                <span>
                  <strong>{activities.length}</strong> Log records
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
                        activities.map((row) => row.subject).filter(Boolean)
                      ).size
                    }
                  </strong>{" "}
                  Subjects
                </span>
              </div>
            }
          />
        )}
      </motion.div>
    </div>
  );
}
