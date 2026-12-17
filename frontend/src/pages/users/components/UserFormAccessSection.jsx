import Icon from "@/components/ui/Icon";
import UserFormSelectField from "./UserFormSelectField";

// Role ও administrator flag-গুলো আলাদা কার্ডে রাখে।
export default function UserFormAccessSection({
  roles,
  selectedRoles,
  onRolesChange,
  flags,
  onFlagChange,
  editing,
  loading,
}) {
  return (
    <section className="user-form-card">
      <div className="user-form-card-heading">
        <span className="user-form-icon">
          <Icon icon="heroicons:shield-check" />
        </span>
        <div>
          <h2>Access &amp; permissions</h2>
          <p>Assign roles and account-level privileges.</p>
        </div>
      </div>
      <div className="user-form-grid user-form-grid-two">
        <UserFormSelectField
          label="Roles"
          value={selectedRoles}
          options={roles}
          onChange={onRolesChange}
          multiple
          placeholder="Search and select roles"
          disabled={loading}
        />
        <div className="user-form-checks">
          <label className="user-form-check">
            <input
              type="checkbox"
              checked={flags.isAdmin}
              onChange={(event) =>
                onFlagChange("isAdmin", event.target.checked)
              }
            />
            <span>
              <strong>Administrator</strong>
              <small>Grant administrative access</small>
            </span>
          </label>
          <label className="user-form-check">
            <input
              type="checkbox"
              checked={flags.isSuperAdmin}
              onChange={(event) =>
                onFlagChange("isSuperAdmin", event.target.checked)
              }
            />
            <span>
              <strong>Super administrator</strong>
              <small>Grant full system access</small>
            </span>
          </label>
          {editing && (
            <label className="user-form-check user-form-check-danger">
              <input
                type="checkbox"
                checked={flags.isBanned}
                onChange={(event) =>
                  onFlagChange("isBanned", event.target.checked)
                }
              />
              <span>
                <strong>Banned account</strong>
                <small>Prevent this user from accessing the system</small>
              </span>
            </label>
          )}
        </div>
      </div>
    </section>
  );
}
