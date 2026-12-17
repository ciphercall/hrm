import SearchableNativeSelect from "@/components/ui/SearchableNativeSelect";
import { Icon } from "./ZktecoDashboardIcons";
import { STAT_CARDS, methodPill } from "./ZktecoDashboardPrimitives";

function PanelHeading({ icon, title, description, headingText, dimText, light }) {
  return (
    <div
      className={`mb-4 flex items-center gap-3 border-b pb-3 ${light ? "border-slate-100" : "border-[#30434a]"}`}
    >
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${light ? "bg-teal-50 text-teal-700" : "bg-teal-500/10 text-teal-300"}`}
      >
        {Icon[icon]}
      </span>
      <div className="min-w-0">
        <h3 className={`text-sm font-semibold ${headingText}`}>{title}</h3>
        <p className={`mt-0.5 text-xs ${dimText}`}>{description}</p>
      </div>
    </div>
  );
}

function EmptyPanel({ icon, title, description, dimText, light }) {
  return (
    <div className="flex min-h-[190px] flex-col items-center justify-center px-4 text-center">
      <span
        className={`mb-3 flex h-12 w-12 items-center justify-center rounded-2xl ${light ? "bg-slate-100 text-slate-400" : "bg-[#24383f] text-teal-300"}`}
      >
        {Icon[icon]}
      </span>
      <p className={`text-sm font-medium ${light ? "text-slate-700" : "text-slate-200"}`}>
        {title}
      </p>
      <p className={`mt-1 max-w-[240px] text-xs leading-5 ${dimText}`}>
        {description}
      </p>
    </div>
  );
}

// Dashboard stat cards আলাদা রাখি যাতে summary data-এর rendering এক জায়গায় থাকে।
export function ZktecoStatCards({
  statValues,
  cardShell,
  dimText,
  light,
  deviceToSync,
  setDeviceToSync,
  knownDevices,
  syncUsers,
}) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
      {STAT_CARDS.map(({ key, label, icon, accent, tint }) => {
        const { value, sub, small } = statValues[key];
        return (
          <div
            key={key}
            className={`${cardShell} min-h-[142px] overflow-hidden border-t-[3px] p-4 transition-transform duration-200 hover:-translate-y-0.5`}
            style={{
              borderTopColor: accent,
              background: `linear-gradient(135deg, ${accent}14, transparent 68%), ${light ? "#ffffff" : "#1c2b32"}`,
            }}
          >
            <div className="flex items-center justify-between gap-3">
              <p className={`text-[11px] font-semibold uppercase tracking-wider ${dimText}`}>
                {label}
              </p>
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 ${tint}`}
                style={{ color: accent }}
              >
                {Icon[icon]}
              </div>
            </div>
            <p
              className={`mt-3 font-bold tracking-tight ${light ? "text-slate-900" : "text-white"} ${small ? "text-lg leading-tight" : "text-3xl"}`}
            >
              {value}
            </p>
            <p className={`mt-1 text-xs ${dimText}`}>{sub}</p>
          </div>
        );
      })}
      <div
        className={`${cardShell} min-h-[142px] overflow-hidden border-t-[3px] p-4 transition-transform duration-200 hover:-translate-y-0.5`}
        style={{
          borderTopColor: "#10b981",
          background: `linear-gradient(135deg, #10b98114, transparent 68%), ${light ? "#ffffff" : "#1c2b32"}`,
        }}
      >
        <div className="flex items-center justify-between gap-3 mb-3">
          <p
            className={`text-[11px] font-semibold uppercase tracking-wider ${dimText}`}
          >
            Sync Users
          </p>
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500 ring-1 ring-emerald-500/20"
          >
            {Icon.sync}
          </div>
        </div>
        <SearchableNativeSelect
          className={`h-9 w-full rounded-lg border px-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/40 mb-2 ${light ? "bg-white border-slate-300 text-slate-700" : "bg-[#19262d] border-[#40545a] text-white"}`}
          value={deviceToSync}
          onChange={(event) => setDeviceToSync(event.target.value)}
        >
          {(knownDevices.length ? knownDevices : [""]).map((serial) => (
            <option key={serial || "none"} value={serial}>
              {serial || "No devices"}
            </option>
          ))}
        </SearchableNativeSelect>
        <button
          disabled={!deviceToSync}
          onClick={syncUsers}
          className="flex h-8 w-full items-center justify-center gap-1 rounded-lg bg-teal-700 py-1.5 text-xs font-semibold text-white transition-all hover:bg-teal-600 active:scale-[.98] disabled:opacity-40"
        >
          {Icon.sync} Queue Sync
        </button>
      </div>
    </div>
  );
}

// API endpoint traffic-কে proportional bar ও method badge দিয়ে দেখাই।
export function ZktecoEndpointTraffic({
  endpointStats,
  endpointMax,
  cardShell,
  headingText,
  dimText,
  bodyText,
  light,
}) {
  return (
    <div className={`${cardShell} p-5 min-h-[300px] lg:col-span-5`}>
      <PanelHeading
        icon="log"
        title="Endpoint traffic"
        description="Requests received by API endpoint"
        headingText={headingText}
        dimText={dimText}
        light={light}
      />
      <div
        className={`space-y-3 max-h-[225px] overflow-y-auto pr-1 [scrollbar-width:thin] ${light ? "[scrollbar-color:#14b8a6_#dbeafe] [&::-webkit-scrollbar-track]:bg-[#dbeafe] [&::-webkit-scrollbar-thumb]:border-[#dbeafe]" : "[scrollbar-color:#14b8a6_#24383f] [&::-webkit-scrollbar-track]:bg-[#24383f] [&::-webkit-scrollbar-thumb]:border-[#24383f]"} [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-thumb]:bg-gradient-to-b [&::-webkit-scrollbar-thumb]:from-teal-400 [&::-webkit-scrollbar-thumb]:to-teal-700 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:border`}
      >
        {!endpointStats.length ? (
          <EmptyPanel
            icon="log"
            title="Traffic will appear here"
            description="Endpoint activity is shown after the integration API receives device requests."
            dimText={dimText}
            light={light}
          />
        ) : (
          endpointStats.map((endpoint, index) => {
            const width = Math.max(
              1,
              Math.round((Number(endpoint.cnt || 0) / endpointMax) * 100)
            );
            return (
              <div key={`${endpoint.endpoint}-${index}`}>
                <div className="flex items-center gap-3 text-sm mb-1.5">
                  <span
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold uppercase ${methodPill(endpoint.method)}`}
                  >
                    {endpoint.method}
                  </span>
                  <span className={`flex-1 truncate font-medium ${bodyText}`}>
                    {endpoint.endpoint}
                  </span>
                  <span
                    className={`tabular-nums ${light ? "text-slate-500" : "text-[#b8cae4]"}`}
                  >
                    {endpoint.cnt}
                  </span>
                </div>
                <div
                  className={`h-2 w-full rounded-full overflow-hidden ${light ? "bg-slate-200" : "bg-[#314b72]"}`}
                >
                  <div
                    className={`h-full rounded-full ${String(endpoint.method).toUpperCase() === "GET" ? "bg-teal-500" : "bg-emerald-500"}`}
                    style={{ width: `${width}%` }}
                  />
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

// Upload type-এর distribution donut ও legend একই panel-এ দেখাই।
export function ZktecoUploadDistribution({
  donut,
  cardShell,
  headingText,
  dimText,
  light,
}) {
  return (
    <div className={`${cardShell} p-5 min-h-[300px] lg:col-span-3`}>
      <PanelHeading
        icon="shield"
        title="Upload mix"
        description="Data sent by device type"
        headingText={headingText}
        dimText={dimText}
        light={light}
      />
      {!donut.total ? (
        <div className="flex min-h-[190px] flex-col items-center justify-center text-center">
          <div
            className={`relative mb-3 flex h-24 w-24 items-center justify-center rounded-full border-[10px] ${light ? "border-slate-100" : "border-[#30434a]"}`}
          >
            <span
              className={`absolute inset-[-10px] rounded-full border-[10px] border-t-teal-500/70 border-r-cyan-500/50 border-b-transparent border-l-transparent ${light ? "opacity-80" : "opacity-90"}`}
            />
            <span className={light ? "text-teal-600" : "text-teal-300"}>
              {Icon.shield}
            </span>
          </div>
          <p className={`text-sm font-medium ${light ? "text-slate-700" : "text-slate-200"}`}>
            Waiting for upload data
          </p>
          <p className={`mt-1 max-w-[220px] text-xs leading-5 ${dimText}`}>
            Upload types and their share will show once device traffic arrives.
          </p>
        </div>
      ) : (
        <>
          <div
            className="w-48 h-48 mx-auto rounded-full relative"
            style={{ background: donut.background }}
          >
            <div
              className={`absolute inset-10 rounded-full ${light ? "bg-white border border-slate-200" : "bg-[#1c2b32] border border-[#30434a]"}`}
            />
          </div>
          <div className="mt-5 flex flex-wrap justify-center gap-x-4 gap-y-2">
            {donut.legend.map((item) => (
              <div
                key={item.label}
                className={`inline-flex items-center gap-1.5 text-xs ${light ? "text-slate-600" : "text-[#b8cae4]"}`}
              >
                <span
                  className="inline-block w-3 h-3 rounded-sm"
                  style={{ background: item.color }}
                />
                <span>{item.label}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// Device status, network address এবং last-seen information তালিকাভুক্ত করি।
export function ZktecoConnectedDevices({
  devices,
  cardShell,
  headingText,
  dimText,
  bodyText,
  light,
  timeAgo,
}) {
  return (
    <div className={`${cardShell} p-5 min-h-[300px] lg:col-span-4`}>
      <PanelHeading
        icon="wifi"
        title="Connected devices"
        description={`${devices.length} device${devices.length === 1 ? "" : "s"} registered`}
        headingText={headingText}
        dimText={dimText}
        light={light}
      />
      <div
        className={`space-y-3 max-h-[225px] overflow-y-auto pr-1 [scrollbar-width:thin] ${light ? "[scrollbar-color:#94a3b8_#e2e8f0] [&::-webkit-scrollbar-track]:bg-[#e2e8f0] [&::-webkit-scrollbar-thumb]:border-[#e2e8f0]" : "[scrollbar-color:#587078_#24383f] [&::-webkit-scrollbar-track]:bg-[#24383f] [&::-webkit-scrollbar-thumb]:border-[#24383f]"} [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-thumb]:bg-teal-700 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:border`}
      >
        {!devices.length ? (
          <EmptyPanel
            icon="wifi"
            title="No devices connected"
            description="Registered device status and last-seen time will appear here."
            dimText={dimText}
            light={light}
          />
        ) : (
          devices.map((device) => (
            <div
              key={device.sn}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 ${light ? "bg-slate-50 border border-slate-200" : "bg-[#24383f] border border-[#40545a]"}`}
            >
              <span className="relative flex h-2.5 w-2.5 shrink-0">
                {device.is_online && (
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                )}
                <span
                  className={`relative inline-flex rounded-full h-2.5 w-2.5 ${device.is_online ? "bg-emerald-400" : "bg-slate-500"}`}
                />
              </span>
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-medium truncate ${bodyText}`}>
                  {device.sn}
                </p>
                <p className={`text-xs truncate ${dimText}`}>
                  {device.ip || "—"} ·{" "}
                  {device.last_seen ? timeAgo(device.last_seen) : "never"}
                </p>
              </div>
              <span
                className={`text-xs font-medium ${device.is_online ? (light ? "text-emerald-600" : "text-emerald-300") : dimText}`}
              >
                {device.is_online ? "online" : "offline"}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

// চারটি summary panel-কে আগের grid বিন্যাসেই পাশাপাশি উপস্থাপন করি।
export default function ZktecoDashboardSummary(props) {
  return (
    <>
      <ZktecoStatCards {...props} />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <ZktecoEndpointTraffic {...props} />
        <ZktecoUploadDistribution {...props} />
        <ZktecoConnectedDevices {...props} />
      </div>
    </>
  );
}
