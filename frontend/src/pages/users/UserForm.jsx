import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import Icon from "@/components/ui/Icon";
import UserService from "@/services/UserService";
import SectorService from "@/services/SectorService";
import RoleService from "@/services/RoleService";
import EmployeeService from "@/services/EmployeeService";
import ZoneService from "@/services/ZoneService";
import { parseIdList } from "./userData";
import UserFormAccountSection from "./components/UserFormAccountSection";
import UserFormAccessSection from "./components/UserFormAccessSection";
import UserFormOrganizationSection from "./components/UserFormOrganizationSection";
import UserFormFooter from "./components/UserFormFooter";
import "./UserForm.css";

const numericOptions = (values) =>
  (values || [])
    .map((item) => ({
      label: item?.label || "",
      value: Number(item?.value),
    }))
    .filter((item) => item.label && Number.isFinite(item.value));
const selectedOptions = (items, labelKey, idKey) =>
  (items || [])
    .map((item) => ({
      label: item?.[labelKey] || item?.name || "",
      value: Number(item?.[idKey] ?? item?.id),
    }))
    .filter((item) => item.label && Number.isFinite(item.value));
const messageFrom = (error) =>
  error?.response?.data?.message ||
  Object.values(error?.response?.data?.errors || {})
    .flat()
    .join(" ") ||
  "Something went wrong. Please try again.";

export default function UserForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const submitting = useRef(false);
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [isBanned, setIsBanned] = useState(false);
  const [employeeCount, setEmployeeCount] = useState("");
  const [roles, setRoles] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [zones, setZones] = useState([]);
  const [selectedRoles, setSelectedRoles] = useState([]);
  const [selectedSectors, setSelectedSectors] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [selectedZones, setSelectedZones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError("");
    setSubmitError("");
    Promise.allSettled([
      new SectorService().options(),
      new RoleService().options(),
      new EmployeeService().getEmpFoundList(),
      new ZoneService().options(),
      editing ? new UserService().getOne(id) : Promise.resolve(null),
    ])
      .then((results) => {
        if (!active) return;
        const [
          sectorResult,
          roleResult,
          employeeResult,
          zoneResult,
          userResult,
        ] = results;
        const failedLabels = [];
        if (sectorResult.status === "fulfilled")
          setSectors(numericOptions(sectorResult.value));
        else failedLabels.push("sectors");
        if (roleResult.status === "fulfilled")
          setRoles(numericOptions(roleResult.value));
        else failedLabels.push("roles");
        if (employeeResult.status === "fulfilled")
          setEmployees(
            (employeeResult.value || [])
              .map((employee) => ({
                label:
                  `${employee?.first_name || ""} ${employee?.last_name || ""} (${employee?.emp_id || employee?.id})`.trim(),
                value: Number(employee?.id),
              }))
              .filter((option) => Number.isFinite(option.value))
          );
        else failedLabels.push("employees");
        if (zoneResult.status === "fulfilled")
          setZones(numericOptions(zoneResult.value));
        else failedLabels.push("zones");

        if (editing && userResult.status === "fulfilled") {
          const user = userResult.value;
          if (!user) failedLabels.push("user details");
          else {
            setName(user.name || "");
            setUsername(user.username || "");
            setEmail(user.email || "");
            setIsAdmin(!!Number(user.isAdmin));
            setIsSuperAdmin(!!Number(user.isSuperAdmin));
            setIsBanned(!!Number(user.isBanned));
            setEmployeeCount(user.employeeCount ?? "");
            setSelectedRoles(selectedOptions(user.roles, "roleName", "roleId"));
            setSelectedSectors(
              selectedOptions(user.sectors, "name", "sectorId")
            );
            setSelectedEmployee(
              user.employeeId
                ? {
                    label: user.employeeName || `Employee ${user.employeeId}`,
                    value: Number(user.employeeId),
                  }
                : null
            );
            // The API can return zoneId as a JSON string (for example, `["6"]`)
            // as well as an array or a single ID. Normalize all supported shapes
            // before matching the available select options.
            const zoneIds = parseIdList(user.zoneId)
              .map(Number)
              .filter(Number.isFinite);
            const availableZones =
              zoneResult.status === "fulfilled"
                ? numericOptions(zoneResult.value)
                : [];
            setSelectedZones(
              availableZones.filter((zone) => zoneIds.includes(zone.value))
            );
          }
        } else if (editing && userResult.status === "rejected")
          failedLabels.push("user details");

        if (failedLabels.length)
          setLoadError(
            `Could not load ${failedLabels.join(", ")}. Retry before saving.`
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [editing, id, retry]);

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting.current || loading || loadError) return;
    setSubmitError("");
    submitting.current = true;
    setSaving(true);
    const payload = {
      name: name.trim(),
      username: username.trim(),
      email: email.trim(),
      isAdmin: isAdmin ? "1" : "0",
      isSuperAdmin: isSuperAdmin ? "1" : "0",
      ...(editing ? { isBanned: isBanned ? "1" : "0" } : {}),
      employeeId: selectedEmployee?.value || null,
      roleIds: selectedRoles.map((role) => Number(role.value)),
      sectorIds: selectedSectors.map((sector) => Number(sector.value)),
      zoneId: selectedZones.map((zone) => Number(zone.value)),
      employeeCount:
        employeeCount !== "" ? Number.parseInt(employeeCount, 10) : null,
      ...(!editing || password ? { password } : {}),
      ...(editing ? { _method: "PUT" } : {}),
    };
    try {
      if (editing) await new UserService().update(id, payload);
      else await new UserService().create(payload);
      toast.success(
        editing ? "User updated successfully." : "User created successfully."
      );
      navigate("/users");
    } catch (cause) {
      setSubmitError(messageFrom(cause));
      toast.error(messageFrom(cause));
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  // Extracted form controls receive the same state values and setters as before.
  const accountValues = { name, username, email, password, employeeCount };
  const accountChange = (key, value) =>
    ({
      name: setName,
      username: setUsername,
      email: setEmail,
      password: setPassword,
      employeeCount: setEmployeeCount,
    })[key](value);
  const accessFlags = { isAdmin, isSuperAdmin, isBanned };
  const changeAccessFlag = (key, value) =>
    ({
      isAdmin: setIsAdmin,
      isSuperAdmin: setIsSuperAdmin,
      isBanned: setIsBanned,
    })[key](value);
  const organizationChoices = { employees, sectors, zones };
  const organizationSelection = {
    employee: selectedEmployee,
    sectors: selectedSectors,
    zones: selectedZones,
  };
  const changeOrganizationSelection = (key, value) =>
    ({
      employee: setSelectedEmployee,
      sectors: setSelectedSectors,
      zones: setSelectedZones,
    })[key](value);

  return (
    <main className="user-form-page">
      <header className="user-form-heading">
        <div>
          <span>USER MANAGEMENT</span>
          <h1>{editing ? "Edit user" : "Create user"}</h1>
          <p>
            {editing
              ? "Update account details, access and employee assignments."
              : "Set up an account and configure its access."}
          </p>
        </div>
        <Link to="/users" className="user-form-back">
          <Icon icon="heroicons:arrow-left" />
          Back to users
        </Link>
      </header>
      <form className="user-form" onSubmit={handleSubmit}>
        {loadError && (
          <div className="user-form-error" role="alert">
            <Icon icon="heroicons:exclamation-circle" />
            <span>{loadError}</span>
            <button
              type="button"
              onClick={() => setRetry((value) => value + 1)}
              disabled={loading}
            >
              Retry
            </button>
          </div>
        )}
        {submitError && (
          <div className="user-form-error" role="alert">
            <Icon icon="heroicons:exclamation-circle" />
            <span>{submitError}</span>
          </div>
        )}

        <UserFormAccountSection
          values={accountValues}
          onChange={accountChange}
          editing={editing}
          showPassword={showPassword}
          onTogglePassword={() => setShowPassword((value) => !value)}
        />
        <UserFormAccessSection
          roles={roles}
          selectedRoles={selectedRoles}
          onRolesChange={setSelectedRoles}
          flags={accessFlags}
          onFlagChange={changeAccessFlag}
          editing={editing}
          loading={loading}
        />
        <UserFormOrganizationSection
          choices={organizationChoices}
          selected={organizationSelection}
          onSelectionChange={changeOrganizationSelection}
          loading={loading}
        />
        {/* Card-গুলোর আলাদা component-এ একই form state পাঠানো হয়; submit flow অপরিবর্তিত। */}
        <UserFormFooter
          loading={loading}
          saving={saving}
          editing={editing}
          loadError={loadError}
        />
      </form>
    </main>
  );
}
