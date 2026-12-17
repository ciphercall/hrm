import React, {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { useSelector } from "react-redux";
import { motion, useReducedMotion } from "framer-motion";
import AuthorizationService from "@/services/AuthorizationService";
import RoleService from "@/services/RoleService";
import permissions from "@/constant/permissions";
import Renderer from "@/components/ui/authorization/Renderer";
import GlobalFilters from "@/components/ui/GlobalFilters";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import TableActionMenu from "@/components/ui/TableActionMenu";
import GlobalDeleteConfirmation from "@/components/ui/GlobalDeleteConfirmation";
import Icon from "@/components/ui/Icon";
import "../circular/CircularIndex.css";
import "../employees/css/Employees.css";

const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));
const roleName = (role) =>
  role?.roleName || `Role #${role?.roleId ?? role?.id ?? ""}`;
const roleId = (role) => role?.roleId ?? role?.id;

function RoleActions({ role, onSuccess }) {
  const { user } = useSelector((state) => state.auth);
  const authorization = new AuthorizationService(user || null);
  const can = (permission) =>
    authorization.canRender([permission], user?.permissions || []);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const items = [
    {
      label: "View",
      icon: "heroicons:eye",
      permission: permissions.roles.read,
      to: `/roles/${roleId(role)}`,
    },
    {
      label: "Edit",
      icon: "heroicons:pencil-square",
      permission: permissions.roles.update,
      to: `/update-role/${roleId(role)}`,
    },
    {
      label: "Delete",
      icon: "heroicons:trash",
      permission: permissions.roles.delete,
      danger: true,
      onClick: () => setDeleteOpen(true),
    },
  ].filter((item) => can(item.permission));
  return (
    <>
      <TableActionMenu label={`Actions for ${roleName(role)}`} items={items} />
      {can(permissions.roles.delete) && (
        <GlobalDeleteConfirmation
          open={deleteOpen}
          setOpen={setDeleteOpen}
          hideTrigger
          id={roleId(role)}
          name={roleName(role)}
          onDelete={(id) => new RoleService().delete(id)}
          onSuccess={onSuccess}
        />
      )}
    </>
  );
}

export default function RolesIndex() {
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [print, setPrint] = useState(false);
  const reduced = useReducedMotion();
  const { user } = useSelector((state) => state.auth);
  const authorization = new AuthorizationService(user || null);
  const canPrint = authorization.canRender(
    [permissions.roles.print],
    user?.permissions || []
  );
  const refresh = useCallback(() => setRetry((value) => value + 1), []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    new RoleService()
      .getAll()
      .then((list) => {
        if (active) {
          const nextRoles = Array.isArray(list) ? list : [];
          setRoles(nextRoles);
        }
      })
      .catch(() => {
        if (active) {
          setError("Unable to load roles. Please retry.");
          toast.error("Failed to load roles.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [retry]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return roles.filter(
      (role) =>
        !term ||
        `${roleId(role)} ${roleName(role)}`.toLowerCase().includes(term)
    );
  }, [roles, query]);
  const columns = useMemo(
    () => [
      {
        name: "ID",
        width: "100px",
        sortable: true,
        selector: (role) => roleId(role),
      },
      {
        name: "Role name",
        minWidth: "260px",
        sortable: true,
        selector: roleName,
        cell: (role) => <strong>{roleName(role)}</strong>,
      },
      {
        name: "Actions",
        width: "90px",
        cell: (role) => <RoleActions role={role} onSuccess={refresh} />,
      },
    ],
    [refresh]
  );
  const pdfColumns = [
    {
      key: "id",
      label: "ID",
      width: "15%",
      lines: (role) => [roleId(role) ?? "—"],
    },
    {
      key: "name",
      label: "Role name",
      width: "85%",
      lines: (role) => [roleName(role)],
    },
  ];
  const fields = [
    {
      key: "search",
      label: "Search roles",
      placeholder: "Search by ID or role name",
      type: "text",
      value: search,
      onChange: (value) => {
        setSearch(value);
        setQuery(value);
        setPrint(false);
      },
    },
  ];
  const csv = filtered.map((role) => ({
    ID: roleId(role),
    "Role name": roleName(role),
  }));

  return (
    <div className="employee-list-page role-list-page">
      <header className="employee-page-heading">
        <div>
          <h1>ROLES</h1>
          <p>Manage roles and their assigned system permissions.</p>
        </div>
        <Renderer permissions={[permissions.roles.create]}>
          <Link
            className="global-filters-link global-filters-add"
            to="/create-role"
          >
            <Icon icon="heroicons:plus" />
            Add role
          </Link>
        </Renderer>
      </header>
      <GlobalFilters
        title="Find roles"
        columns={1}
        fields={fields}
        loading={loading}
        onSearch={() => {
          setQuery(search);
          setPrint(false);
        }}
        onReset={() => {
          setSearch("");
          setQuery("");
          setPrint(false);
        }}
        onRefresh={refresh}
        actions={
          <>
            <ExportCSV data={csv} />
            {canPrint && (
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
        key={print ? "print" : "table"}
        initial={reduced ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduced ? 0 : 0.18 }}
      >
        {print && canPrint ? (
          <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
            <TablePdfViewer
              title="Role Report"
              filename="roles.pdf"
              columns={pdfColumns}
              data={filtered}
              totalRows={filtered.length}
            />
          </Suspense>
        ) : (
          <GlobalTable
            key={query}
            title="Role Overview"
            description="Roles and system permission access."
            columns={columns}
            data={filtered}
            loading={loading}
            emptyMessage="No roles match this search."
            summary={
              <>
                <span>
                  <strong>{filtered.length}</strong> Roles
                </span>
                <span>
                  <strong>{roles.length}</strong> Total available
                </span>
              </>
            }
          />
        )}
      </motion.div>
    </div>
  );
}
