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
import AuthorizationService from "@/services/AuthorizationService";
import PermissionService from "@/services/PermissionService";
import permissions from "@/constant/permissions";
import Renderer from "@/components/ui/authorization/Renderer";
import GlobalFilters from "@/components/ui/GlobalFilters";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import TableActionMenu from "@/components/ui/TableActionMenu";
import GlobalDeleteConfirmation from "@/components/ui/GlobalDeleteConfirmation";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Textinput from "@/components/ui/Textinput";
import Textarea from "@/components/ui/Textarea";
import Icon from "@/components/ui/Icon";
import "../circular/CircularIndex.css";
import "../employees/css/Employees.css";
import "./Permissions.css";

const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));
const permissionName = (row) =>
  row?.permissionName ||
  row?.name ||
  `Permission #${row?.permissionId ?? row?.id ?? ""}`;
const permissionId = (row) => row?.permissionId ?? row?.id;

function PermissionActions({ row, onSuccess }) {
  const { user } = useSelector((state) => state.auth);
  const authorization = new AuthorizationService(user || null);
  const can = (permission) =>
    authorization.canRender([permission], user?.permissions || []);
  const [viewOpen, setViewOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const items = [
    {
      label: "View",
      icon: "heroicons:eye",
      permission: permissions.permissions.read,
      onClick: () => setViewOpen(true),
    },
    {
      label: "Edit",
      icon: "heroicons:pencil-square",
      permission: permissions.permissions.update,
      onClick: () => setEditOpen(true),
    },
    {
      label: "Delete",
      icon: "heroicons:trash",
      permission: permissions.permissions.delete,
      danger: true,
      onClick: () => setDeleteOpen(true),
    },
  ].filter((item) => can(item.permission));
  return (
    <>
      <TableActionMenu
        label={`Actions for ${permissionName(row)}`}
        items={items}
      />
      <Modal
        title="Permission details"
        activeModal={viewOpen}
        setActiveModal={() => setViewOpen(true)}
        onClose={() => setViewOpen(false)}
        hideTrigger
        centered
        className="max-w-lg permission-modal"
        themeClass="permission-modal-heading"
      >
        <div className="permission-detail-card">
          <div className="permission-detail-icon">
            <Icon icon="heroicons:shield-check" />
          </div>
          <div className="permission-detail-main">
            <span className="permission-detail-eyebrow">ACCESS PERMISSION</span>
            <h3>{permissionName(row)}</h3>
            <span className="permission-detail-id">
              ID · {permissionId(row) ?? "—"}
            </span>
          </div>
          <section className="permission-detail-description">
            <span>Description</span>
            <p>{row.description || "Description not available."}</p>
          </section>
        </div>
      </Modal>
      <Modal
        title="Edit permission"
        activeModal={editOpen}
        setActiveModal={() => setEditOpen(true)}
        onClose={() => setEditOpen(false)}
        hideTrigger
        centered
        className="max-w-lg permission-modal"
        themeClass="permission-modal-heading"
      >
        <PermissionForm
          row={row}
          onClose={() => setEditOpen(false)}
          onSuccess={onSuccess}
        />
      </Modal>
      {can(permissions.permissions.delete) && (
        <GlobalDeleteConfirmation
          open={deleteOpen}
          setOpen={setDeleteOpen}
          hideTrigger
          id={permissionId(row)}
          name={permissionName(row)}
          onDelete={(id) => new PermissionService().delete(id)}
          onSuccess={onSuccess}
        />
      )}
    </>
  );
}

function PermissionForm({ row, onClose, onSuccess }) {
  const editing = Boolean(row);
  const [name, setName] = useState(
    permissionName(row) === "Permission #"
      ? ""
      : row?.permissionName || row?.name || ""
  );
  const [description, setDescription] = useState(row?.description || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const submit = async (event) => {
    event.preventDefault();
    if (!name.trim()) {
      setError("Permission name is required.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const payload = new FormData();
      payload.append("name", name.trim());
      payload.append("description", description.trim());
      const service = new PermissionService();
      if (editing) await service.update(permissionId(row), payload);
      else await service.create(payload);
      await onSuccess();
      onClose();
      toast.success(editing ? "Permission updated." : "Permission created.");
    } catch (cause) {
      setError(
        cause?.response?.data?.message ||
          `Unable to ${editing ? "update" : "create"} permission. Please try again.`
      );
    } finally {
      setSaving(false);
    }
  };
  return (
    <form onSubmit={submit} className="space-y-3">
      <Textinput
        label="Permission name"
        placeholder="Enter permission name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        required
      />
      <Textarea
        label="Description"
        placeholder="Enter description (optional)"
        value={description}
        onChange={(event) => setDescription(event.target.value)}
      />
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" className="btn-light" onClick={onClose}>
          Cancel
        </Button>
        <Button
          type="submit"
          className="btn-primary"
          isLoading={saving}
          disabled={saving}
        >
          {editing ? "Save changes" : "Create permission"}
        </Button>
      </div>
    </form>
  );
}

export default function PermissionsIndex() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [print, setPrint] = useState(false);
  const reduced = useReducedMotion();
  const { user } = useSelector((state) => state.auth);
  const authorization = new AuthorizationService(user || null);
  const canCreate = authorization.canRender(
    [permissions.permissions.create],
    user?.permissions || []
  );
  const canPrint = authorization.canRender(
    [permissions.permissions.print],
    user?.permissions || []
  );
  const refresh = useCallback(() => setRetry((value) => value + 1), []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    new PermissionService()
      .getAll()
      .then((list) => {
        if (active) setRows(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        if (active) {
          setError("Unable to load permissions. Please retry.");
          toast.error("Failed to load permissions.");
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
    return rows.filter(
      (row) =>
        !term ||
        `${permissionId(row)} ${permissionName(row)} ${row.description || ""}`
          .toLowerCase()
          .includes(term)
    );
  }, [rows, query]);
  const columns = useMemo(
    () => [
      {
        name: "ID",
        width: "90px",
        sortable: true,
        selector: (row) => permissionId(row),
      },
      {
        name: "Permission",
        minWidth: "220px",
        sortable: true,
        selector: permissionName,
        cell: (row) => <strong>{permissionName(row)}</strong>,
      },
      {
        name: "Description",
        selector: (row) => row.description || "Description not available.",
      },
      {
        name: "Actions",
        width: "90px",
        cell: (row) => <PermissionActions row={row} onSuccess={refresh} />,
      },
    ],
    [refresh]
  );
  const pdfColumns = [
    {
      key: "id",
      label: "ID",
      width: "12%",
      lines: (row) => [permissionId(row) ?? "—"],
    },
    {
      key: "name",
      label: "Permission",
      width: "38%",
      lines: (row) => [permissionName(row)],
    },
    {
      key: "description",
      label: "Description",
      width: "50%",
      lines: (row) => [row.description || "Description not available."],
    },
  ];
  const fields = [
    {
      key: "search",
      label: "Search permissions",
      placeholder: "Search by ID or permission name",
      type: "text",
      value: search,
      onChange: (value) => {
        setSearch(value);
        setQuery(value);
        setPrint(false);
      },
    },
  ];
  const csv = filtered.map((row) => ({
    ID: permissionId(row),
    Permission: permissionName(row),
    Description: row.description || "Description not available.",
  }));

  return (
    <div className="employee-list-page permission-page">
      <header className="employee-page-heading">
        <div>
          <h1>PERMISSIONS</h1>
          <p>Manage access permissions available across the system.</p>
        </div>
        {canCreate && (
          <button
            type="button"
            className="global-filters-link global-filters-add"
            onClick={() => setCreateOpen(true)}
          >
            <Icon icon="heroicons:plus" />
            Add permission
          </button>
        )}
      </header>
      <GlobalFilters
        title="Find permissions"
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
              title="Permissions"
              filename="permissions.pdf"
              columns={pdfColumns}
              data={filtered}
              totalRows={filtered.length}
            />
          </Suspense>
        ) : (
          <GlobalTable
            key={query}
            title="Permission Overview"
            description="System access permissions."
            columns={columns}
            data={filtered}
            loading={loading}
            emptyMessage="No permissions match this search."
            summary={
              <>
                <span>
                  <strong>{filtered.length}</strong> Permissions
                </span>
                <span>
                  <strong>{rows.length}</strong> Total available
                </span>
              </>
            }
          />
        )}
      </motion.div>
      {canCreate && (
        <Modal
          title="Add permission"
          activeModal={createOpen}
          setActiveModal={() => setCreateOpen(true)}
          onClose={() => setCreateOpen(false)}
          hideTrigger
          centered
          className="max-w-lg permission-modal"
          themeClass="permission-modal-heading"
        >
          <PermissionForm
            onClose={() => setCreateOpen(false)}
            onSuccess={refresh}
          />
        </Modal>
      )}
    </div>
  );
}
