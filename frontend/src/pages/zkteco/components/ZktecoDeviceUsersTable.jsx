// Table header-এ dashboard-এর আগের light/dark mode style রাখি।
function TH({ children, light }) {
  return (
    <th
      className={`px-4 py-4 text-left text-[11px] font-semibold uppercase tracking-wider border-b ${light ? "text-slate-500 border-slate-200" : "text-teal-200 border-[#30434a]"}`}
    >
      {children}
    </th>
  );
}

// Table cell-এ আগের spacing, text color এবং caller-এর অতিরিক্ত class রাখি।
function TD({ children, cls = "", light }) {
  return (
    <td
      className={`px-4 py-4 text-sm border-b ${light ? "text-slate-700 border-slate-200" : "text-slate-100 border-[#30434a]"} ${cls}`}
    >
      {children}
    </td>
  );
}

// Device users, sector/device context এবং edit/delete action আগের table layout-এ দেখাই।
export default function ZktecoDeviceUsersTable({
  light,
  users,
  onEdit,
  onDelete,
  timeAgo,
  icons,
}) {
  return (
    <div
      className={`${light ? "rounded-2xl bg-white border border-slate-200 shadow-sm" : "rounded-2xl bg-[#1c2b32] border border-[#30434a] shadow-sm"}`}
    >
      <div
        className={`px-6 py-4 border-b flex items-center justify-between ${light ? "border-slate-200" : "border-[#30434a]"}`}
      >
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-cyan-500/15 text-cyan-400 flex items-center justify-center">
            {icons.users}
          </div>
          <h3
            className={`text-sm font-semibold ${light ? "text-slate-900" : "text-white"}`}
          >
            Device Users
          </h3>
        </div>
        <span
          className={`px-2.5 py-1 rounded-full text-xs ${light ? "bg-slate-100 border border-slate-200 text-slate-700" : "bg-teal-900/30 border border-teal-700/40 text-teal-200"}`}
        >
          {users.length} users
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full border-separate border-spacing-0">
          <thead>
            <tr
              className={
                light
                  ? "border-b border-slate-200"
                  : "border-b border-[#30434a]"
              }
            >
              <TH light={light}>Device</TH>
              <TH light={light}>PIN</TH>
              <TH light={light}>Employee</TH>
              <TH light={light}>Privilege</TH>
              <TH light={light}>Card</TH>
              <TH light={light}>Group</TH>
              <TH light={light}>Updated</TH>
              <TH light={light}>Actions</TH>
            </tr>
          </thead>
          <tbody>
            {users.length ? (
              users.map((user) => (
                <tr
                  key={user.id}
                  className={`${light ? "hover:bg-slate-50" : "hover:bg-[#24383f]"} transition-colors`}
                >
                  <TD light={light} cls="font-mono text-xs">
                    <div>{user.deviceName || user.device_sn}</div>
                    <div
                      className={`text-[11px] ${light ? "text-slate-500" : "text-slate-400"}`}
                    >
                      {user.sectorName || "Unassigned sector"}
                    </div>
                  </TD>
                  <TD light={light}>
                    <span
                      className={`px-3 py-1 rounded-md font-semibold text-sm ${light ? "bg-slate-100 text-slate-900" : "bg-[#24383f] text-slate-100"}`}
                    >
                      {user.pin}
                    </span>
                  </TD>
                  <TD light={light} cls="font-medium text-slate-900">
                    <div>{user.employee?.name || user.name}</div>
                    <div
                      className={`text-xs ${light ? "text-slate-500" : "text-slate-400"}`}
                    >
                      Model ID:{" "}
                      {user.employee?.id || user.employeeId || user.pin}
                    </div>
                  </TD>
                  <TD
                    light={light}
                    cls={light ? "text-slate-900" : "text-[#9ab0cc]"}
                  >
                    {user.privilege || "—"}
                  </TD>
                  <TD
                    light={light}
                    cls={light ? "text-slate-900" : "text-[#9ab0cc]"}
                  >
                    {user.card_no || user.card || "—"}
                  </TD>
                  <TD
                    light={light}
                    cls={light ? "text-slate-900" : "text-[#9ab0cc]"}
                  >
                    {user.group_id || user.group || "—"}
                  </TD>
                  <TD
                    light={light}
                    cls={`text-xs ${light ? "text-slate-900" : "text-[#9ab0cc]"}`}
                  >
                    {user.updated_at ? timeAgo(user.updated_at) : "—"}
                  </TD>
                  <TD>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => onEdit(user)}
                        type="button"
                        className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${light ? "text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200" : "text-slate-200 bg-[#24383f] hover:bg-[#30474e] border border-[#40545a]"}`}
                      >
                        {icons.edit} Edit
                      </button>
                      <button
                        onClick={() => onDelete(user)}
                        type="button"
                        className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${light ? "text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200" : "text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20"}`}
                      >
                        {icons.trash} Delete
                      </button>
                    </div>
                  </TD>
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={8}
                  className="py-16 text-center text-slate-600 text-sm"
                >
                  No users found for the current sector or device filter
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
