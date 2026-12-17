import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import Icon from "@/components/ui/Icon";
import PermissionService from "@/services/PermissionService";
import RoleService from "@/services/RoleService";
import "./RoleForm.css";

export default function CreateRole() {
  const navigate = useNavigate();
  const { id } = useParams();
  const submitting = useRef(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [permissions, setPermissions] = useState([]);
  const [permissionMap, setPermissionMap] = useState(null);
  const [permissionLoading, setPermissionLoading] = useState(true);
  const [permissionError, setPermissionError] = useState("");
  const [permissionRetry, setPermissionRetry] = useState(0);
  const [roleLoading, setRoleLoading] = useState(Boolean(id));
  const [roleError, setRoleError] = useState("");
  const [roleRetry, setRoleRetry] = useState(0);
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setPermissionLoading(true);
    setPermissionError("");
    const service = new PermissionService();
    service
      .getAll()
      .then((list) => {
        if (active) setPermissionMap(service.groupByKey(list || []));
      })
      .catch(() => {
        if (active)
          setPermissionError("Could not load permissions. Please try again.");
      })
      .finally(() => {
        if (active) setPermissionLoading(false);
      });
    return () => {
      active = false;
    };
  }, [permissionRetry]);

  useEffect(() => {
    if (!id) {
      setRoleLoading(false);
      return undefined;
    }
    let active = true;
    setRoleLoading(true);
    setRoleError("");
    new RoleService()
      .getOne(id)
      .then((role) => {
        if (!active) return;
        if (!role) throw new Error("Role not found.");
        setName(role.roleName || "");
        setDescription(role.description || "");
        setPermissions(
          (role.permissions || [])
            .map((permission) =>
              Number(permission?.permissionId ?? permission?.id ?? permission)
            )
            .filter(Number.isFinite)
        );
      })
      .catch(() => {
        if (active) setRoleError("Unable to load this role. Please retry.");
      })
      .finally(() => {
        if (active) setRoleLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, roleRetry]);

  const groups = useMemo(
    () =>
      permissionMap ? new PermissionService().mapToArray(permissionMap) : [],
    [permissionMap]
  );
  const visibleGroups = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return groups;
    return groups
      .map((group) => ({
        ...group,
        actions: group.actions.filter((action) =>
          `${group.header} ${action.label}`.toLowerCase().includes(term)
        ),
      }))
      .filter(
        (group) =>
          group.header.toLowerCase().includes(term) || group.actions.length > 0
      );
  }, [groups, search]);
  const visibleIds = visibleGroups
    .flatMap((group) => group.actions.map((action) => Number(action.value)))
    .filter(Number.isFinite);
  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => permissions.includes(id));

  const toggleGroup = (actions, checked) => {
    const ids = actions
      .map((action) => Number(action.value))
      .filter(Number.isFinite);
    setPermissions((current) =>
      checked
        ? [...new Set([...current, ...ids])]
        : current.filter((id) => !ids.includes(id))
    );
  };

  const togglePermission = (action, checked) => {
    const id = Number(action.value);
    if (!Number.isFinite(id)) return;
    setPermissions((current) =>
      checked
        ? [...new Set([...current, id])]
        : current.filter((value) => value !== id)
    );
  };

  async function handleCreate(event) {
    event.preventDefault();
    if (submitting.current) return;
    setError("");
    if (!name.trim()) {
      setError("Please enter a role name.");
      return;
    }
    submitting.current = true;
    setSaving(true);
    try {
      const payload = { roleName: name.trim(), permission: [...permissions] };
      if (id) {
        await new RoleService().update(id, payload);
        toast.success("Role updated successfully.");
      } else {
        await new RoleService().create(payload);
        toast.success("Role created successfully.");
      }
      navigate("/roles");
    } catch (cause) {
      setError(
        cause?.response?.data?.message ||
          Object.values(cause?.response?.data?.errors || {})
            .flat()
            .join(" ") ||
          `Unable to ${id ? "update" : "create"} role. Please try again.`
      );
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  return (
    <main className="role-create-page">
      <header className="role-create-heading">
        <div>
          <span className="role-create-kicker">ROLE MANAGEMENT</span>
          <h1>{id ? "Edit role" : "Create role"}</h1>
          <p>
            {id
              ? "Update the role details and permissions."
              : "Create a role and choose the permissions it can access."}
          </p>
        </div>
        <Link className="role-create-back" to="/roles">
          <Icon icon="heroicons:arrow-left" />
          Back to roles
        </Link>
      </header>

      <form className="role-create-form" onSubmit={handleCreate}>
        {roleLoading && (
          <div className="role-create-empty" role="status">
            <span className="role-create-spinner" />
            Loading role details…
          </div>
        )}
        {roleError && (
          <div className="role-create-error" role="alert">
            <Icon icon="heroicons:exclamation-circle" />
            {roleError}
            <button
              type="button"
              onClick={() => setRoleRetry((value) => value + 1)}
            >
              Retry
            </button>
          </div>
        )}
        {error && (
          <div className="role-create-error" role="alert">
            <Icon icon="heroicons:exclamation-circle" />
            {error}
          </div>
        )}
        <section className="role-create-card role-create-details">
          <div className="role-create-section-heading">
            <span className="role-create-section-icon">
              <Icon icon="heroicons:identification" />
            </span>
            <div>
              <h2>Role details</h2>
              <p>Give this role a clear name and description.</p>
            </div>
          </div>
          <div className="role-create-fields">
            <label className="role-create-field">
              <span>
                Role name <b>*</b>
              </span>
              <input
                autoFocus
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. HR Manager"
                required
                maxLength={100}
              />
            </label>
            <label className="role-create-field">
              <span>Description</span>
              <textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Briefly describe this role"
                rows={3}
              />
            </label>
          </div>
        </section>

        <section className="role-create-card role-create-permissions">
          <div className="role-create-section-heading">
            <span className="role-create-section-icon">
              <Icon icon="heroicons:lock-closed" />
            </span>
            <div>
              <h2>Permissions</h2>
              <p>Select the actions this role is allowed to perform.</p>
            </div>
            <span className="role-create-selected">
              <strong>{permissions.length}</strong> selected
            </span>
          </div>
          <div className="role-create-permission-tools">
            <label className="role-create-search">
              <Icon icon="heroicons:magnifying-glass" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search permissions"
              />
            </label>
            <label className="role-create-select-all">
              <input
                type="checkbox"
                checked={allVisibleSelected}
                disabled={permissionLoading || !visibleIds.length}
                onChange={(event) =>
                  toggleGroup(
                    visibleGroups.flatMap((group) => group.actions),
                    event.target.checked
                  )
                }
              />
              Select all shown
            </label>
          </div>
          {permissionError && (
            <div className="role-create-error" role="alert">
              {permissionError}
              <button
                type="button"
                onClick={() => setPermissionRetry((value) => value + 1)}
              >
                Retry
              </button>
            </div>
          )}
          {permissionLoading ? (
            <div className="role-create-empty" role="status">
              <span className="role-create-spinner" />
              Loading permissions…
            </div>
          ) : visibleGroups.length ? (
            <div className="role-create-groups">
              {visibleGroups.map((group) => {
                const ids = group.actions
                  .map((action) => Number(action.value))
                  .filter(Number.isFinite);
                const checked =
                  ids.length > 0 && ids.every((id) => permissions.includes(id));
                return (
                  <section className="role-create-group" key={group.header}>
                    <header>
                      <label>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(event) =>
                            toggleGroup(group.actions, event.target.checked)
                          }
                        />
                        <span>{group.header}</span>
                      </label>
                      <small>
                        {ids.filter((id) => permissions.includes(id)).length}/
                        {ids.length}
                      </small>
                    </header>
                    <div className="role-create-actions">
                      {group.actions.map((action) => (
                        <label key={action.value}>
                          <input
                            type="checkbox"
                            checked={permissions.includes(Number(action.value))}
                            onChange={(event) =>
                              togglePermission(action, event.target.checked)
                            }
                          />
                          <span>{action.label}</span>
                        </label>
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          ) : (
            <div className="role-create-empty">
              {search
                ? "No permissions match your search."
                : "No permissions are available."}
            </div>
          )}
        </section>

        <footer className="role-create-footer">
          <span>
            Fields marked <b>*</b> are required
          </span>
          <div>
            <Link className="role-create-cancel" to="/roles">
              Cancel
            </Link>
            <button
              className="role-create-submit"
              type="submit"
              disabled={
                saving || permissionLoading || roleLoading || Boolean(roleError)
              }
            >
              {saving ? (
                <>
                  <span className="role-create-spinner" />
                  {id ? "Updating…" : "Creating…"}
                </>
              ) : (
                <>
                  <Icon icon={id ? "heroicons:check" : "heroicons:plus"} />
                  {id ? "Update role" : "Create role"}
                </>
              )}
            </button>
          </div>
        </footer>
      </form>
    </main>
  );
}
