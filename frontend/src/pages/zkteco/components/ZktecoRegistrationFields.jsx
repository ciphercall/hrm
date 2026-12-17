import { getInputPlaceholder } from "@/components/ui/inputPlaceholder";
import SearchableNativeSelect from "@/components/ui/SearchableNativeSelect";
import Select from "react-select";
import { Icon } from "./ZktecoRegisterPrimitives";

// Sector, device, employee এবং access fields-কে আগের registration form-এ সাজাই।
export default function ZktecoRegistrationFields({
  model,
  light,
  inputCls,
  selectStyles,
}) {
  const {
    form,
    setForm,
    onSubmit,
    selectedSectorOption,
    sectorOptions,
    selectedDeviceOption,
    filteredDeviceOptions,
    selectedEmployee,
    setSelectedEmployee,
    employeeOptions,
    employeeLoading,
    editingId,
    employeeSearchTimerRef,
    loadEmployees,
    syncFromDevice,
    submitting,
  } = model;
  return (
    <form onSubmit={onSubmit} className="p-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {/* Sector */}
        <div>
          <label
            className={`block text-xs font-medium mb-1.5 ${light ? "text-slate-600" : "text-[#9ab0cc]"}`}
          >
            Sector <span className="text-rose-400">*</span>
          </label>
          <Select
            value={selectedSectorOption}
            options={sectorOptions}
            placeholder="Select sector..."
            styles={selectStyles}
            onChange={(option) => {
              setSelectedEmployee(null);
              setEmployeeOptions([]);
              setForm((s) => ({
                ...s,
                sectorId: option ? String(option.value) : "",
                device_sn: "",
                employeeId: "",
              }));

              if (option) {
                loadEmployees("", option.value);
              }
            }}
          />
        </div>
        <div>
          <label
            className={`block text-xs font-medium mb-1.5 ${light ? "text-slate-600" : "text-[#9ab0cc]"}`}
          >
            Device <span className="text-rose-400">*</span>
          </label>
          <Select
            value={selectedDeviceOption}
            options={filteredDeviceOptions}
            isDisabled={!form.sectorId}
            placeholder={
              form.sectorId
                ? "Select approved device..."
                : "Select sector first..."
            }
            styles={selectStyles}
            onChange={(option) => {
              setForm((s) => ({
                ...s,
                device_sn: option ? option.value : "",
              }));
            }}
          />
          <p
            className={`mt-1 text-xs ${light ? "text-slate-500" : "text-[#7f96b5]"}`}
          >
            Only approved devices assigned to the selected sector are available
            here.
          </p>
        </div>
        {/* Employee */}
        <div>
          <label
            className={`block text-xs font-medium mb-1.5 ${light ? "text-slate-600" : "text-[#9ab0cc]"}`}
          >
            Employee <span className="text-rose-400">*</span>
          </label>
          <Select
            value={selectedEmployee}
            options={employeeOptions}
            isLoading={employeeLoading}
            isDisabled={!!editingId || !form.sectorId}
            placeholder={
              editingId
                ? "Employee is fixed for existing registration"
                : form.sectorId
                  ? "Search employee…"
                  : "Select sector first..."
            }
            styles={selectStyles}
            onInputChange={(value, meta) => {
              if (meta.action === "input-change") {
                if (employeeSearchTimerRef.current) {
                  window.clearTimeout(employeeSearchTimerRef.current);
                }
                employeeSearchTimerRef.current = window.setTimeout(() => {
                  loadEmployees(value, form.sectorId);
                }, 300);
              }
              return value;
            }}
            onChange={(option) => {
              setSelectedEmployee(option || null);
              setForm((s) => ({
                ...s,
                employeeId: option ? String(option.value) : "",
              }));
            }}
          />
        </div>
        {/* PIN preview */}
        <div>
          <label
            className={`block text-xs font-medium mb-1.5 ${light ? "text-slate-600" : "text-[#9ab0cc]"}`}
          >
            Canonical PIN
          </label>
          <input
            className={inputCls}
            value={selectedEmployee?.employee?.id || form.employeeId}
            readOnly
            placeholder="Employee model ID will be used as PIN"
          />
          <p
            className={`mt-1 text-xs ${light ? "text-slate-500" : "text-[#7f96b5]"}`}
          >
            Only the employee model ID is sent to the device as the PIN.
          </p>
        </div>
        {/* Name preview */}
        <div>
          <label
            className={`block text-xs font-medium mb-1.5 ${light ? "text-slate-600" : "text-[#9ab0cc]"}`}
          >
            Employee Name
          </label>
          <input
            className={inputCls}
            value={selectedEmployee?.employee?.name || ""}
            readOnly
            placeholder="Selected employee name"
          />
          {selectedEmployee?.employee?.currentDeviceName && !editingId && (
            <p
              className={`mt-1 text-xs ${light ? "text-amber-600" : "text-amber-300"}`}
            >
              {selectedEmployee.employee.currentDeviceIdentifier ===
              form.device_sn
                ? `Already registered on ${selectedEmployee.employee.currentDeviceName}. Use Edit below instead of registering the same employee again.`
                : `Already registered on ${selectedEmployee.employee.currentDeviceName}. Delete that device registration before moving the employee.`}
            </p>
          )}
        </div>
        {/* Privilege */}
        <div>
          <label
            className={`block text-xs font-medium mb-1.5 ${light ? "text-slate-600" : "text-[#9ab0cc]"}`}
          >
            Privilege Level
          </label>
          <SearchableNativeSelect
            className={inputCls}
            value={form.privilege}
            onChange={(e) =>
              setForm((s) => ({
                ...s,
                privilege: Number(e.target.value),
              }))
            }
          >
            <option value={0}>User</option>
            <option value={2}>Enroller</option>
            <option value={6}>Admin</option>
            <option value={14}>Super Admin</option>
          </SearchableNativeSelect>
        </div>
        {/* Card */}
        <div>
          <label
            className={`block text-xs font-medium mb-1.5 ${light ? "text-slate-600" : "text-[#9ab0cc]"}`}
          >
            Card Number
          </label>
          <input
            className={inputCls}
            placeholder="Optional card number…"
            value={form.card_no}
            onChange={(e) =>
              setForm((s) => ({ ...s, card_no: e.target.value }))
            }
          />
        </div>
        <div>
          <label
            className={`block text-xs font-medium mb-1.5 ${light ? "text-slate-600" : "text-[#9ab0cc]"}`}
          >
            Device Password
          </label>
          <input
            className={inputCls}
            type="password"
            autoComplete="new-password"
            maxLength={32}
            placeholder={
              editingId
                ? "Leave blank to keep current device password"
                : "Optional device login password…"
            }
            value={form.device_password}
            onChange={(e) =>
              setForm((s) => ({ ...s, device_password: e.target.value }))
            }
          />
          <p
            className={`mt-1 text-xs ${light ? "text-slate-500" : "text-[#7f96b5]"}`}
          >
            {editingId
              ? "Provide a new password only when you want to replace the current one on the device."
              : "This password is pushed to the device so the user can sign in there before enrolling fingerprint or face."}
          </p>
        </div>
        {/* Group */}
        <div>
          <label
            className={`block text-xs font-medium mb-1.5 ${light ? "text-slate-600" : "text-[#9ab0cc]"}`}
          >
            Group ID{" "}
            <span className={light ? "text-slate-400" : "text-[#7f96b5]"}>
              (1–99)
            </span>
          </label>
          <input
            placeholder={getInputPlaceholder({
              label: "Group ID",
              type: "number",
            })}
            className={inputCls}
            type="number"
            min="1"
            max="99"
            value={form.group_id}
            onChange={(e) =>
              setForm((s) => ({ ...s, group_id: Number(e.target.value) }))
            }
          />
        </div>
      </div>

      {/* Action Buttons */}
      <div
        className={`flex flex-wrap items-center gap-3 mt-6 pt-5 border-t ${light ? "border-slate-200" : "border-[#30434a]"}`}
      >
        <button
          type="button"
          onClick={syncFromDevice}
          disabled={!form.device_sn}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all disabled:opacity-40 ${light ? "text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200" : "text-slate-200 bg-[#24383f] hover:bg-[#30474e] border border-[#40545a]"}`}
        >
          {Icon.sync} Sync From Device
        </button>
        <div className="flex-1" />
        <button
          type="submit"
          disabled={submitting}
          className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 active:scale-[.98] transition-all shadow-lg shadow-emerald-500/20 disabled:opacity-60"
        >
          {submitting ? (
            <>
              <span className="h-4 w-4 rounded-full border-2 border-white/20 border-t-white animate-spin" />{" "}
              Processing…
            </>
          ) : editingId ? (
            <>{Icon.check} Update & Sync</>
          ) : (
            <>{Icon.plus} Register & Sync</>
          )}
        </button>
      </div>
    </form>
  );
}
