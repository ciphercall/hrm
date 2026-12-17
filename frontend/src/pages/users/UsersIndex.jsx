import React, {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { useSelector } from "react-redux";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import GlobalFilters from "@/components/ui/GlobalFilters";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Icon from "@/components/ui/Icon";
import Renderer from "@/components/ui/authorization/Renderer";
import AuthorizationService from "@/services/AuthorizationService";
import permissions from "@/constant/permissions";
import EmployeeService from "@/services/EmployeeService";
import UserService from "@/services/UserService";
import ZoneService from "@/services/ZoneService";
import UserStatus from "./components/UserStatus";
import { getRoleNames, getUserType, resolveZoneNames } from "./userData";
import UserActions from "./components/UserActions";
import {
  emptyFilters,
  idOf,
  nameOf,
  statusLabel,
  printColumns,
  userRecordSections,
  statusDetails,
} from "./usersTableConfig";
import "../circular/CircularIndex.css";
import "../employees/css/Employees.css";
import "./Users.css";
const TablePdfViewer = React.lazy(
  () => import("@/components/ui/TablePdfViewer")
);

export default function UsersIndex() {
  const [filters, setFilters] = useState(emptyFilters);
  const [query, setQuery] = useState(emptyFilters);
  const [users, setUsers] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [zones, setZones] = useState([]);
  const [userOptions, setUserOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [print, setPrint] = useState(false);
  const reduced = useReducedMotion();
  const refresh = useCallback(() => setRetry((value) => value + 1), []);

  useEffect(() => {
    let active = true;
    const userService = new UserService();
    Promise.allSettled([
      userService.getAll(),
      new EmployeeService().getEmpFoundList(),
      new ZoneService().options(),
    ]).then((results) => {
      if (!active) return;
      const [allUsers, employeeList, zoneList] = results;
      if (allUsers.status === "fulfilled") {
        const list = allUsers.value || [];
        setUserOptions(
          list.map((item) => ({
            label: item.username || item.name || `User ${item.id}`,
            value: item.id,
          }))
        );
      }
      if (employeeList.status === "fulfilled")
        setEmployees(employeeList.value || []);
      if (zoneList.status === "fulfilled") setZones(zoneList.value || []);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    new UserService()
      .getAll(query.user, query.email, query.employee, query.zone)
      .then((list) => {
        if (active) setUsers(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        if (active) {
          setError("Unable to load users. Please retry.");
          toast.error("Failed to load users. Please try again.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [query, retry]);

  const rows = useMemo(
    () =>
      users.map((user) => {
        const employeeId =
          user.employeeId ?? user.employee_id ?? user.employee?.id;
        return {
          ...user,
          id: idOf(user),
          displayName: nameOf(user),
          userType: getUserType(user),
          employeeName: user.employeeName || "—",
          employeeId: employeeId ?? "—",
          employeeCount: user.employeeCount ?? "—",
          sectors:
            user.sectors
              ?.map((sector) => sector?.name)
              .filter(Boolean)
              .join(", ") || "—",
          zones: resolveZoneNames(user.zoneId, zones) || "—",
          roleLabels: getRoleNames(user),
          emailVerified: user.email_verified_at
            ? new Date(user.email_verified_at).toLocaleDateString()
            : "Not verified",
          statusLabel: statusLabel(user),
          isSuperAdmin: !!Number(user.isSuperAdmin),
          isAdmin: !!Number(user.isAdmin),
          isBanned: !!Number(user.isBanned),
        };
      }),
    [users, zones]
  );

  const columns = useMemo(
    () => [
      {
        name: "User",
        minWidth: "220px",
        sortable: true,
        selector: (row) => row.displayName,
        cell: (row) => (
          <div className="users-identity">
            <span className="users-avatar">
              {row.displayName.trim().charAt(0).toUpperCase()}
            </span>
            <div>
              <strong>{row.displayName}</strong>
              <small>
                @{row.username || "—"} · ID {row.id}
              </small>
            </div>
          </div>
        ),
      },
      {
        name: "Contact",
        minWidth: "210px",
        cell: (row) => (
          <div className="users-cell">
            <strong>{row.email || "—"}</strong>
            <small>Email: {row.emailVerified}</small>
          </div>
        ),
      },
      {
        name: "Employee",
        minWidth: "190px",
        cell: (row) => (
          <div className="users-cell">
            <strong>{row.employeeName}</strong>
            <small>
              ID: {row.employeeId} · Count: {row.employeeCount}
            </small>
          </div>
        ),
      },
      {
        name: "Roles & type",
        minWidth: "180px",
        cell: (row) => (
          <div className="users-cell">
            <strong>{row.roleLabels}</strong>
            <small>{row.userType}</small>
          </div>
        ),
      },
      {
        name: "Sectors",
        minWidth: "160px",
        selector: (row) => row.sectors,
        cell: (row) => row.sectors,
      },
      {
        name: "Zones",
        minWidth: "130px",
        selector: (row) => row.zones,
        cell: (row) => row.zones,
      },
      {
        name: "Account flags",
        minWidth: "190px",
        cell: (row) => (
          <div className="users-flags">
            {row.isSuperAdmin && <span>Super admin</span>}
            {row.isAdmin && <span>Admin</span>}
            {row.isBanned && <span className="is-banned">Banned</span>}
            {!row.isSuperAdmin && !row.isAdmin && !row.isBanned && (
              <span className="is-standard">Standard</span>
            )}
          </div>
        ),
      },
      {
        name: "Status",
        minWidth: "125px",
        cell: (row) => (
          <UserStatus row={statusDetails(row)} onSuccess={refresh} />
        ),
      },
      {
        name: "Actions",
        width: "90px",
        cell: (row) => <UserActions row={row} onSuccess={refresh} />,
      },
    ],
    [refresh]
  );

  const fields = [
    {
      key: "user",
      label: "User",
      type: "select",
      value: filters.user,
      onChange: (value) =>
        setFilters((current) => ({ ...current, user: value })),
      options: userOptions,
      placeholder: "All users",
    },
    {
      key: "email",
      label: "Email",
      type: "text",
      value: filters.email,
      onChange: (value) =>
        setFilters((current) => ({ ...current, email: value })),
      placeholder: "Search email",
    },
    {
      key: "employee",
      label: "Employee",
      type: "select",
      value: filters.employee,
      onChange: (value) =>
        setFilters((current) => ({ ...current, employee: value })),
      options: employees.map((emp) => ({
        label:
          `${emp.first_name || ""} ${emp.last_name || ""} (${emp.emp_id || emp.id})`.trim(),
        value: emp.id,
      })),
      placeholder: "All employees",
    },
    {
      key: "zone",
      label: "Zone",
      type: "select",
      value: filters.zone,
      onChange: (value) =>
        setFilters((current) => ({ ...current, zone: value })),
      options: zones,
      placeholder: "All zones",
    },
  ];
  const csv = rows.map((row) => ({
    ID: row.id,
    Name: row.displayName,
    Username: row.username,
    Email: row.email,
    "User type": row.userType,
    Roles: row.roleLabels,
    Employee: row.employeeName,
    "Employee ID": row.employeeId,
    "Employee count": row.employeeCount,
    Sectors: row.sectors,
    Zones: row.zones,
    "Email verified": row.emailVerified,
    "Super admin": row.isSuperAdmin ? "Yes" : "No",
    Admin: row.isAdmin ? "Yes" : "No",
    Banned: row.isBanned ? "Yes" : "No",
    Status: row.statusLabel,
  }));
  return (
    <div className="circular-workspace employee-workspace users-workspace">
      <header className="circular-page-heading">
        <div>
          <h1>USERS</h1>
          <p>Manage accounts, system access and employee connections.</p>
        </div>
        <Renderer permissions={[permissions.user.create]}>
          <Link
            className="global-filters-link global-filters-add"
            to="/create-user"
          >
            <Icon icon="heroicons:plus" />
            Add user
          </Link>
        </Renderer>
      </header>
      <GlobalFilters
        title="Find users"
        fields={fields}
        loading={loading}
        onSearch={() => {
          setPrint(false);
          setQuery({ ...filters });
        }}
        onReset={() => {
          const clean = emptyFilters();
          setFilters(clean);
          setQuery(clean);
          setPrint(false);
        }}
        onRefresh={refresh}
        actions={
          <>
            <ExportCSV data={csv} />
            <Renderer permissions={[permissions.user.print]}>
              <button
                type="button"
                className="global-filters-link global-filters-print"
                aria-pressed={print}
                disabled={loading}
                onClick={() => setPrint((current) => !current)}
              >
                <Icon icon={print ? "heroicons:x-mark" : "heroicons:printer"} />
                {print ? "Close Print" : "Print Viewer"}
              </button>
            </Renderer>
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
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={print ? "print" : "table"}
          initial={reduced ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? undefined : { opacity: 0, y: -6 }}
          transition={{ duration: reduced ? 0 : 0.18 }}
        >
          {print ? (
            <Renderer permissions={[permissions.user.print]}>
              <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
                <TablePdfViewer
                  title="Users"
                  filename="users.pdf"
                  columns={printColumns}
                  data={rows}
                  totalRows={rows.length}
                  getRowLabel={(row) => row.displayName}
                  recordSections={userRecordSections}
                />
              </Suspense>
            </Renderer>
          ) : (
            <GlobalTable
              title="User Overview"
              description="Accounts, employee records, roles and assigned access."
              columns={columns}
              data={rows}
              loading={loading}
              rowsPerPageOptions={[30, 50, 100]}
              getRowLabel={(row) => row.displayName}
              emptyMessage="No users found. Try adjusting your filters."
              summary={
                <div className="circular-summary">
                  <span>
                    <strong>{rows.length}</strong> Users
                  </span>
                  <span>
                    <strong>
                      {rows.filter((row) => Number(row.status)).length}
                    </strong>{" "}
                    Active
                  </span>
                  <span>
                    <strong>
                      {rows.filter((row) => !Number(row.status)).length}
                    </strong>{" "}
                    Inactive
                  </span>
                </div>
              }
            />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
