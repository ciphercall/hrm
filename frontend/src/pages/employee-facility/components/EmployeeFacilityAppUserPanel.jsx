import { useState } from "react";
import Icon from "@/components/ui/Icon";
import Swicth from "@/components/ui/Switch";
import { generatePassword } from "@/pages/users/userOnboardFields";

const REGENERATE_HINT = "Generate another password";

export default function EmployeeFacilityAppUserPanel({
  form,
  errors,
  appUser,
  onChange,
  onOpenCredentials,
}) {
  const [showPassword, setShowPassword] = useState(false);
  const hasEmployee = Boolean(form.employeeId);
  const enabled = Boolean(form.appUserEnabled);
  const linked = Boolean(appUser?.id);

  const toggle = (key) => (event) => onChange(key, event.target.checked);

  function regenerate() {
    onChange("appUserPassword", generatePassword());
    setShowPassword(true);
  }

  return (
    <section className={`facility-app-user${enabled ? " is-on" : ""}`}>
      <header className="facility-app-user-head">
        <div>
          <h3>Android app user</h3>
          <p>
            Creates the attendance app login for this employee. Leave it off to
            keep this facility web-only.
          </p>
        </div>
        <Swicth
          id="facility-app-user"
          label="Android app user"
          value={enabled}
          disabled={!hasEmployee}
          onChange={toggle("appUserEnabled")}
        />
      </header>

      {!hasEmployee && (
        <p className="facility-app-user-hint">
          Select an employee above to enable the Android app login.
        </p>
      )}

      {enabled && hasEmployee && (
        <div className="facility-app-user-body">
          <div className="employee-form-field">
            <label>Login email (auto-generated)</label>
            <input
              type="email"
              value={form.appUserEmail || ""}
              placeholder="Generating…"
              readOnly
            />
            <small className="facility-app-user-hint">
              Used only for the attendance app — it does not need to exist in
              Gmail.
            </small>
            {errors.appUserEmail && (
              <small className="facility-app-user-error">
                {errors.appUserEmail}
              </small>
            )}
          </div>

          {linked ? (
            <div className="employee-form-field">
              <label>Password</label>
              <p className="facility-app-user-note">
                An account already exists for this employee. Reset the password
                to issue new credentials.
              </p>
              <label className="facility-app-user-check">
                <input
                  type="checkbox"
                  checked={Boolean(form.appUserResetPassword)}
                  onChange={toggle("appUserResetPassword")}
                />
                <span>Reset password on save</span>
              </label>
              <button
                type="button"
                className="facility-app-user-link"
                onClick={() => onOpenCredentials(appUser.id)}
              >
                View credentials &amp; QR
              </button>
            </div>
          ) : (
            <div className="employee-form-field">
              <label>Password</label>
              <div className="facility-app-user-password">
                <input
                  type={showPassword ? "text" : "password"}
                  value={form.appUserPassword || ""}
                  minLength={8}
                  maxLength={50}
                  autoComplete="new-password"
                  onChange={(event) =>
                    onChange("appUserPassword", event.target.value)
                  }
                />
                <button
                  type="button"
                  title={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((current) => !current)}
                >
                  <Icon
                    icon={showPassword ? "heroicons:eye-slash" : "heroicons:eye"}
                  />
                </button>
              </div>
              <button
                type="button"
                className="facility-app-user-link"
                onClick={regenerate}
              >
                {REGENERATE_HINT}
              </button>
              {errors.appUserPassword && (
                <small className="facility-app-user-error">
                  {errors.appUserPassword}
                </small>
              )}
            </div>
          )}

          <div className="employee-form-field">
            <label>App access</label>
            <label className="facility-app-user-check">
              <input
                type="checkbox"
                checked={Boolean(form.appUserMobileAccess)}
                onChange={toggle("appUserMobileAccess")}
              />
              <span>Allow sign-in from the attendance app</span>
            </label>
            {linked && (
              <small className="facility-app-user-hint">
                Turning Android app user off disables app sign-in; the account
                is kept.
              </small>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
