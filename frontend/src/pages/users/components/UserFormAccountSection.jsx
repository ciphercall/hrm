import Icon from "@/components/ui/Icon";

// Label, required-চিহ্ন ও ইনপুটকে একই বিন্যাসে দেখায়।
function Field({ label, children, required = false }) {
  return (
    <label className="user-form-field">
      <span>
        {label}
        {required && <b> *</b>}
      </span>
      {children}
    </label>
  );
}

// অ্যাকাউন্ট পরিচয়, লগইন ও ঐচ্ছিক employee count ইনপুট দেখায়।
export default function UserFormAccountSection({
  values,
  onChange,
  editing,
  showPassword,
  onTogglePassword,
}) {
  return (
    <section className="user-form-card">
      <div className="user-form-card-heading">
        <span className="user-form-icon">
          <Icon icon="heroicons:user" />
        </span>
        <div>
          <h2>Account details</h2>
          <p>Basic profile and sign-in information.</p>
        </div>
      </div>
      <div className="user-form-grid user-form-grid-three">
        <Field label="Full name" required>
          <input
            autoFocus
            required
            value={values.name}
            onChange={(event) => onChange("name", event.target.value)}
            placeholder="Enter full name"
            autoComplete="name"
          />
        </Field>
        <Field label="Username" required>
          <input
            required
            value={values.username}
            onChange={(event) => onChange("username", event.target.value)}
            placeholder="Choose a username"
            autoComplete="username"
          />
        </Field>
        <Field label="Email address" required>
          <input
            required
            type="email"
            value={values.email}
            onChange={(event) => onChange("email", event.target.value)}
            placeholder="name@example.com"
            autoComplete="email"
          />
        </Field>
        <Field
          label={editing ? "New password" : "Password"}
          required={!editing}
        >
          <div className="user-form-password">
            <input
              required={!editing}
              minLength={!editing ? 6 : undefined}
              type={showPassword ? "text" : "password"}
              value={values.password}
              onChange={(event) => onChange("password", event.target.value)}
              placeholder={
                editing
                  ? "Leave blank to keep current password"
                  : "Create a password"
              }
              autoComplete="new-password"
            />
            <button
              type="button"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={onTogglePassword}
            >
              <Icon
                icon={showPassword ? "heroicons:eye-slash" : "heroicons:eye"}
              />
            </button>
          </div>
        </Field>
        <Field label="Employee count">
          <input
            type="number"
            min="0"
            step="1"
            value={values.employeeCount}
            onChange={(event) => onChange("employeeCount", event.target.value)}
            placeholder="Optional count"
          />
        </Field>
      </div>
    </section>
  );
}
