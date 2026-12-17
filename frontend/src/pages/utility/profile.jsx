import React from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import Icon from "@/components/ui/Icon";
import defaultAvatar from "@/components/ui/defaultAvatar";
import "./Profile.css";

const display = (value) => {
  if (value === null || value === undefined || value === "")
    return "Not provided";
  if (Array.isArray(value))
    return value.length
      ? value.map((item) => display(item)).join(", ")
      : "Not provided";
  if (typeof value === "object")
    return value.name || value.roleName || "Not provided";
  return String(value);
};

function InfoCard({ title, icon, children }) {
  return (
    <section className="account-profile-card">
      <h2>
        <span>
          <Icon icon={icon} />
        </span>
        {title}
      </h2>
      <div className="account-profile-card-content">{children}</div>
    </section>
  );
}

function InfoItem({ label, value, href }) {
  const content =
    href && value && value !== "Not provided" ? (
      <a href={href}>{value}</a>
    ) : (
      <span>{value}</span>
    );
  return (
    <div className="account-profile-item">
      <small>{label}</small>
      {content}
    </div>
  );
}

const Profile = () => {
  const user = useSelector((state) => state.auth.user) || {};
  const roles = (user.roles || user.roles2 || [])
    .map((role) => role?.roleName || role?.name)
    .filter(Boolean);
  const name = user.name || user.username || "My profile";
  const email = user.email || user.userEmail;
  const phone = user.phone || user.mobile || user.phoneNumber;
  const employee = user.employee || {};
  const active = !!Number(user.status);
  const fallbackAvatar = defaultAvatar(user.gender || employee.gender);
  const avatar =
    user.image || user.photo || user.profileImage || fallbackAvatar;

  return (
    <main className="account-profile-page">
      <header className="account-profile-heading">
        <div>
          <span>ACCOUNT</span>
          <h1>My profile</h1>
          <p>Your account details and organization access.</p>
        </div>
      </header>

      <section className="account-profile-hero">
        <div className="account-profile-hero-glow" />
        <img
          src={avatar}
          alt={`${name} profile`}
          onError={(event) => {
            event.currentTarget.src = fallbackAvatar;
          }}
        />
        <div className="account-profile-identity">
          <span className="account-profile-kicker">PERSONAL ACCOUNT</span>
          <h2>{name}</h2>
          <p>
            {user.designation ||
              employee.designation?.name ||
              (roles.length ? roles.join(" · ") : "HRM ERP user")}
          </p>
        </div>
        <span
          className={`account-profile-status ${active ? "is-active" : "is-inactive"}`}
        >
          <i />
          {active ? "Active" : "Inactive"}
        </span>
      </section>

      <div className="account-profile-grid">
        <InfoCard title="Account information" icon="heroicons:identification">
          <InfoItem label="Full name" value={display(user.name)} />
          <InfoItem
            label="Username"
            value={user.username ? `@${user.username}` : "Not provided"}
          />
          <InfoItem
            label="Email address"
            value={display(email)}
            href={email ? `mailto:${email}` : null}
          />
          <InfoItem
            label="Phone number"
            value={display(phone)}
            href={phone ? `tel:${phone}` : null}
          />
          <InfoItem
            label="Account type"
            value={
              user.employeeId || user.employee
                ? "Employee account"
                : "System account"
            }
          />
          <InfoItem label="User ID" value={display(user.id)} />
        </InfoCard>

        <InfoCard title="Roles & access" icon="heroicons:shield-check">
          <div className="account-profile-item account-profile-roles">
            <small>Assigned roles</small>
            <div>
              {roles.length ? (
                roles.map((role) => <span key={role}>{role}</span>)
              ) : (
                <span className="account-profile-empty">
                  No role information
                </span>
              )}
            </div>
          </div>
          <InfoItem
            label="Administrator"
            value={Number(user.isAdmin) === 1 ? "Yes" : "No"}
          />
          <InfoItem
            label="Super administrator"
            value={Number(user.isSuperAdmin) === 1 ? "Yes" : "No"}
          />
          <InfoItem
            label="Banned account"
            value={Number(user.isBanned) === 1 ? "Yes" : "No"}
          />
          <InfoItem
            label="Employee count"
            value={display(user.employeeCount)}
          />
        </InfoCard>

        <InfoCard title="Organization" icon="heroicons:building-office-2">
          <InfoItem
            label="Employee"
            value={display(user.employeeName || employee.name)}
          />
          <InfoItem
            label="Employee ID"
            value={display(employee.emp_id || user.employeeId)}
          />
          <InfoItem
            label="Company"
            value={display(employee.company?.name || user.company?.name)}
          />
          <InfoItem
            label="Department"
            value={display(employee.department?.name || user.department?.name)}
          />
          <InfoItem
            label="Designation"
            value={display(employee.designation?.name || user.designation)}
          />
          <InfoItem label="Sectors" value={display(user.sectors)} />
          <InfoItem
            label="Zones"
            value={display(user.zoneName || user.zoneId)}
          />
          {user.employeeId && (
            <Link
              to={`/employee-details/${user.employeeId}`}
              className="account-profile-employee-link"
            >
              <Icon icon="heroicons:arrow-top-right-on-square" />
              View employee profile
            </Link>
          )}
        </InfoCard>
      </div>
    </main>
  );
};

export default Profile;
