import React, { useState } from "react";
import { getInputPlaceholder } from "@/components/ui/inputPlaceholder";
import SearchableNativeSelect from "@/components/ui/SearchableNativeSelect";

// device user-এর edit form ও delete confirmation আলাদা component-এ রাখে।
export function EditModal({
  user,
  onSave,
  onClose,
  saving,
  light = false,
  icons,
}) {
  // বর্তমান device user থেকে edit form-এর initial value তৈরি করে।
  const [form, setForm] = useState({
    name: user.name || "",
    privilege:
      user.privilege === "Admin"
        ? 6
        : user.privilege === "Super Admin"
          ? 14
          : user.privilege === "Enroller"
            ? 2
            : 0,
    card_no: user.card || "",
    group_id: user.group || 1,
  });
  // input পরিবর্তনে কেবল সংশ্লিষ্ট field-এর value update করে।
  const change = (k) => (e) => setForm((s) => ({ ...s, [k]: e.target.value }));
  const inputCls = light
    ? "w-full px-3 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-900 text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-300 transition-all"
    : "w-full px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-sm placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all";
  const selectStyle = { colorScheme: light ? "light" : "dark" };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className={`absolute inset-0 ${light ? "bg-slate-900/25" : "bg-black/60 backdrop-blur-sm"}`}
        onClick={onClose}
      />
      <div
        className={`relative w-full max-w-md rounded-2xl p-6 ${light ? "bg-white border border-slate-200 shadow-xl shadow-slate-200/70" : "bg-[#0f172a] border border-white/10 shadow-2xl shadow-black/50"}`}
      >
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3
              className={`text-base font-semibold ${light ? "text-slate-900" : "text-white"}`}
            >
              Edit User
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              PIN {user.pin} · {user.device_sn}
            </p>
          </div>
          <button
            onClick={onClose}
            className={`p-1.5 rounded-lg transition-colors ${light ? "text-slate-500 hover:bg-slate-100 hover:text-slate-900" : "text-slate-400 hover:bg-white/10 hover:text-white"}`}
          >
            {icons.x}
          </button>
        </div>
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">
              Full Name
            </label>
            <input
              placeholder={getInputPlaceholder({
                label: "Full Name",
              })}
              className={inputCls}
              value={form.name}
              onChange={change("name")}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">
              Privilege
            </label>
            <SearchableNativeSelect
              className={inputCls}
              style={selectStyle}
              value={form.privilege}
              onChange={(e) =>
                setForm((s) => ({ ...s, privilege: Number(e.target.value) }))
              }
            >
              <option value={0}>User</option>
              <option value={2}>Enroller</option>
              <option value={6}>Admin</option>
              <option value={14}>Super Admin</option>
            </SearchableNativeSelect>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                Card Number
              </label>
              <input
                placeholder={getInputPlaceholder({
                  label: "Card Number",
                })}
                className={inputCls}
                value={form.card_no}
                onChange={change("card_no")}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                Group ID
              </label>
              <input
                placeholder={getInputPlaceholder({
                  label: "Group ID",
                  type: "number",
                })}
                className={inputCls}
                type="number"
                min={1}
                max={99}
                value={form.group_id}
                onChange={(e) =>
                  setForm((s) => ({ ...s, group_id: Number(e.target.value) }))
                }
              />
            </div>
          </div>
        </div>
        <div className="flex gap-3 mt-6">
          <button
            onClick={onClose}
            className={`flex-1 py-2.5 rounded-xl text-sm font-medium border transition-all ${light ? "text-slate-700 bg-slate-100 border-slate-200 hover:bg-slate-200" : "text-slate-300 bg-white/5 border-white/10 hover:bg-white/10"}`}
          >
            Cancel
          </button>
          <button
            disabled={saving}
            onClick={() => onSave({ ...form, disabled: !!user.disabled })}
            className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 active:scale-[.98] transition-all shadow-lg shadow-blue-500/20 disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {saving ? (
              <span className="h-4 w-4 rounded-full border-2 border-white/20 border-t-white animate-spin" />
            ) : (
              icons.save
            )}
            {saving ? "Saving…" : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Delete Confirm Modal ────────────────────────────────────── */
export function DeleteModal({
  user,
  onConfirm,
  onClose,
  deleting,
  light = false,
  icons,
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className={`absolute inset-0 ${light ? "bg-slate-900/25" : "bg-black/60 backdrop-blur-sm"}`}
        onClick={onClose}
      />
      <div
        className={`relative w-full max-w-sm rounded-2xl p-6 text-center ${light ? "bg-white border border-slate-200 shadow-xl shadow-slate-200/70" : "bg-[#0f172a] border border-white/10 shadow-2xl shadow-black/50"}`}
      >
        <div
          className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4 ${light ? "bg-rose-100 text-rose-600 ring-1 ring-rose-200" : "bg-rose-500/15 ring-1 ring-rose-500/30 text-rose-400"}`}
        >
          {icons.trash}
        </div>
        <h3
          className={`text-base font-semibold mb-1 ${light ? "text-slate-900" : "text-white"}`}
        >
          Delete User
        </h3>
        <p className="text-sm text-slate-500 mb-5">
          Delete{" "}
          <strong className={light ? "text-slate-900" : "text-white"}>
            {user.name}
          </strong>{" "}
          (PIN {user.pin}) from the app now and queue the device delete?
        </p>
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className={`flex-1 py-2.5 rounded-xl text-sm font-medium border transition-all ${light ? "text-slate-700 bg-slate-100 border-slate-200 hover:bg-slate-200" : "text-slate-300 bg-white/5 border-white/10 hover:bg-white/10"}`}
          >
            Cancel
          </button>
          <button
            disabled={deleting}
            onClick={onConfirm}
            className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-rose-600 to-rose-500 hover:from-rose-500 hover:to-rose-400 active:scale-[.98] transition-all shadow-lg shadow-rose-500/20 disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {deleting ? (
              <span className="h-4 w-4 rounded-full border-2 border-white/20 border-t-white animate-spin" />
            ) : (
              icons.trash
            )}
            {deleting ? "Deleting…" : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}
