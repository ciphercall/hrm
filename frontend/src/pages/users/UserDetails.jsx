import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Icon from "@/components/ui/Icon";
import UserService from "@/services/UserService";
import ZoneService from "@/services/ZoneService";
import Loading from "@/components/Loading";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import UserStatus from "./components/UserStatus";
import usePrintView from "@/hooks/usePrintView";
import { getRoleNames, getUserType, resolveZoneNames } from "./userData";
import "./UserDetails.css";

const valueOrDash = (value) =>
  value === null || value === undefined || value === "" ? "—" : value;

function Detail({ label, value }) {
  return (
    <div className="user-details-item">
      <span>{label}</span>
      <strong>{valueOrDash(value)}</strong>
    </div>
  );
}

function TagList({ values, empty = "None assigned" }) {
  return values?.length ? (
    <div className="user-details-tags">
      {values.map((value, index) => (
        <span key={`${value}-${index}`}>{value}</span>
      ))}
    </div>
  ) : (
    <span className="user-details-empty-value">{empty}</span>
  );
}

export default function UserDetails() {
  const { id } = useParams();
  const [user, setUser] = useState(null);
  const [zones, setZones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const { printRef, printView, printFrame } = usePrintView({
    title: user ? `User · ${user.name || user.username || id}` : "User details",
    printStyles:
      ".user-details-print{height:235mm;min-height:235mm;max-height:235mm;display:flex;flex-direction:column;box-sizing:border-box;font-size:10px;break-inside:avoid;page-break-inside:avoid}.user-details-profile,.user-details-card{break-inside:avoid;page-break-inside:avoid;border:1px solid #bbb;background:#fff!important;color:#111;box-shadow:none}.user-details-profile{gap:8px;margin-bottom:6px;padding:7px 9px}.user-details-avatar{width:34px;height:34px;flex-basis:34px;border-radius:8px;font-size:15px}.user-details-profile-copy h2{margin:1px 0;font-size:14px}.user-details-profile-copy p{font-size:9px}.user-details-badges{gap:4px}.user-details-status,.user-details-badge{padding:3px 6px;font-size:8px}.user-details-badges .global-status-trigger{padding:2px 5px;border-color:#aaa;background:#fff;color:#111;font-size:8px}.user-details-grid{flex:1;min-height:0;align-items:stretch;grid-template-rows:minmax(0,0.8fr) minmax(0,1.2fr);gap:6px}.user-details-card{padding:8px 10px}.user-details-card>header{gap:7px;margin-bottom:6px;padding-bottom:5px}.user-details-icon{width:25px;height:25px;flex-basis:25px;border-radius:6px}.user-details-icon svg{width:13px;height:13px}.user-details-card>header h2{font-size:11px}.user-details-card>header p{margin-top:1px;font-size:8px}.user-details-items{gap:4px;align-content:space-between;flex:1}.user-details-items-two{margin-top:5px}.user-details-card-wide{display:flex;flex-direction:column}.user-details-item{gap:2px;padding:4px 6px;border-color:#ccc;background:#fff}.user-details-item>span,.user-details-list>span{font-size:7px;color:#555}.user-details-item strong{font-size:9px;color:#111}.user-details-list{flex:1;align-content:center;gap:4px;margin-top:5px;padding:5px 7px;border-color:#ccc;background:#fff}.user-details-tags{gap:3px}.user-details-tags>span,.user-details-status,.user-details-badge{padding:2px 5px;border-color:#aaa;background:#fff;color:#111;font-size:8px}.user-details-empty-value{font-size:9px;color:#111}.user-details-employee-link{margin-top:5px;color:#111;font-size:9px}.user-details-profile-copy h2,.user-details-item strong,.user-details-card>header h2{color:#111}.user-details-profile-copy>span,.user-details-profile-copy p{color:#444}.user-details-status.is-inactive,.user-details-badge.is-banned{background:#fff;color:#111}.user-details-item,.user-details-list{background:#fff;border-color:#ccc}@page{size:A4 portrait;margin:5mm}",
  });
  const refreshUser = useCallback(async () => {
    const latest = await new UserService().getOne(id);
    if (latest) setUser(latest);
  }, [id]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    Promise.allSettled([
      new UserService().getOne(id),
      new ZoneService().options(),
    ])
      .then(([userResult, zoneResult]) => {
        if (!active) return;
        if (userResult.status === "fulfilled" && userResult.value)
          setUser(userResult.value);
        else setError("Unable to load this user. Please retry.");
        if (zoneResult.status === "fulfilled") setZones(zoneResult.value || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, retry]);

  if (loading && !user)
    return (
      <div className="user-details-page">
        <Loading />
      </div>
    );

  if (error && !user)
    return (
      <main className="user-details-page">
        <header className="user-details-heading">
          <div>
            <span>USER MANAGEMENT</span>
            <h1>User details</h1>
          </div>
          <Link to="/users" className="user-details-button">
            <Icon icon="heroicons:arrow-left" />
            Back to users
          </Link>
        </header>
        <div className="user-details-error" role="alert">
          <Icon icon="heroicons:exclamation-circle" />
          <span>{error}</span>
          <button type="button" onClick={() => setRetry((value) => value + 1)}>
            Retry
          </button>
        </div>
      </main>
    );

  const zoneNames = resolveZoneNames(user?.zoneId, zones)
    .split(", ")
    .filter(Boolean);
  const roles =
    getRoleNames(user) === "—" ? [] : getRoleNames(user).split(", ");
  const sectors = (user?.sectors || [])
    .map((sector) => sector?.name)
    .filter(Boolean);
  const active = !!Number(user?.status);
  const userName = user?.name || user?.username || `User #${id}`;

  return (
    <main className="user-details-page">
      <header className="user-details-heading">
        <div>
          <span>USER MANAGEMENT</span>
          <h1>User details</h1>
          <p>Account profile, system access and organization assignments.</p>
        </div>
        <div className="user-details-toolbar">
          <Link
            to="/users"
            className="user-details-button"
            aria-label="Back to users"
            title="Back to users"
          >
            <Icon icon="heroicons:arrow-left" />
            Back to users
          </Link>
          <Renderer permissions={[permissions.user.print]}>
            <button
              type="button"
              className="user-details-button"
              aria-label="Print user details"
              title="Print user details"
              disabled={!user || loading}
              onClick={printView}
            >
              <Icon icon="heroicons:printer" />
              Print
            </button>
          </Renderer>
          <Renderer permissions={[permissions.user.update]}>
            <Link
              to={`/update-user/${id}`}
              className="user-details-button is-primary"
              aria-label="Edit user"
              title="Edit user"
            >
              <Icon icon="heroicons:pencil-square" />
              Edit user
            </Link>
          </Renderer>
        </div>
      </header>
      {error && (
        <div className="user-details-error is-inline" role="alert">
          <Icon icon="heroicons:exclamation-circle" />
          <span>{error} Some information may be unavailable.</span>
          <button type="button" onClick={() => setRetry((value) => value + 1)}>
            Retry
          </button>
        </div>
      )}

      <div ref={printRef} className="user-details-print">
        <section className="user-details-profile">
          <div className="user-details-avatar">
            {userName.trim().charAt(0).toUpperCase()}
          </div>
          <div className="user-details-profile-copy">
            <span>USER ID {user?.id ?? id}</span>
            <h2>{userName}</h2>
            <p>
              @{valueOrDash(user?.username)} <i>·</i> {valueOrDash(user?.email)}
            </p>
          </div>
          <div className="user-details-badges">
            <UserStatus
              row={{ ...user, status: active ? "active" : "inactive" }}
              onSuccess={refreshUser}
            />
            {Number(user?.isSuperAdmin) === 1 && (
              <span className="user-details-badge">Super admin</span>
            )}
            {Number(user?.isAdmin) === 1 && (
              <span className="user-details-badge">Admin</span>
            )}
            {Number(user?.isBanned) === 1 && (
              <span className="user-details-badge is-banned">Banned</span>
            )}
          </div>
        </section>

        <div className="user-details-grid">
          <section className="user-details-card">
            <header>
              <span className="user-details-icon">
                <Icon icon="heroicons:identification" />
              </span>
              <div>
                <h2>Account information</h2>
                <p>Login and account properties</p>
              </div>
            </header>
            <div className="user-details-items">
              <Detail label="Full name" value={user?.name} />
              <Detail label="Username" value={user?.username} />
              <Detail label="Email address" value={user?.email} />
              <Detail
                label="Email verified"
                value={
                  user?.email_verified_at
                    ? new Date(user.email_verified_at).toLocaleDateString()
                    : "Not verified"
                }
              />
              <Detail label="User type" value={getUserType(user)} />
              <Detail label="Employee count" value={user?.employeeCount} />
            </div>
          </section>

          <section className="user-details-card">
            <header>
              <span className="user-details-icon">
                <Icon icon="heroicons:shield-check" />
              </span>
              <div>
                <h2>Roles & access</h2>
                <p>Assigned roles and privilege flags</p>
              </div>
            </header>
            <div className="user-details-list">
              <span>Assigned roles</span>
              <TagList values={roles} empty="No roles assigned" />
            </div>
            <div className="user-details-items user-details-items-two">
              <Detail
                label="Administrator"
                value={Number(user?.isAdmin) === 1 ? "Yes" : "No"}
              />
              <Detail
                label="Super administrator"
                value={Number(user?.isSuperAdmin) === 1 ? "Yes" : "No"}
              />
              <Detail
                label="Banned account"
                value={Number(user?.isBanned) === 1 ? "Yes" : "No"}
              />
            </div>
          </section>

          <section className="user-details-card user-details-card-wide">
            <header>
              <span className="user-details-icon">
                <Icon icon="heroicons:building-office-2" />
              </span>
              <div>
                <h2>Employee access</h2>
                <p>Employee, sector and zone assignments</p>
              </div>
            </header>
            <div className="user-details-items user-details-items-two">
              <Detail label="Employee" value={user?.employeeName} />
              <Detail
                label="Employee ID"
                value={
                  user?.employee?.emp_id ||
                  user?.employeeId ||
                  user?.employee_id
                }
              />
            </div>
            <div className="user-details-list">
              <span>Sectors</span>
              <TagList values={sectors} empty="No sectors assigned" />
            </div>
            <div className="user-details-list">
              <span>Zones</span>
              <TagList values={zoneNames} empty="No zones assigned" />
            </div>
            {user?.employeeId && (
              <Link
                to={`/employee-details/${user.employeeId}`}
                className="user-details-employee-link"
              >
                <Icon icon="heroicons:arrow-top-right-on-square" />
                View employee profile
              </Link>
            )}
          </section>
        </div>
      </div>
      {printFrame}
    </main>
  );
}
