import React from "react";
import Select from "react-select";
import { SECTIONS } from "../attendanceHistoryFields";

const multiselectStyles = {
  control: (base) => ({ ...base, minHeight: 26 }),
  menuPortal: (base) => ({ ...base, zIndex: 60 }),
};

/**
 * Filter field definitions for GlobalFilters. All four data groups are represented here:
 * check-ins/check-outs (punch source), manual edits, leaves and absences.
 */
export default function buildHistoryFields({
  draft,
  patch,
  toggleSection,
  sectors,
  employees,
  leaveTypes,
  employeeLoading,
}) {
  const employeeOptions = employees || [];

  return [
    {
      key: "sectorId",
      label: "Sector",
      type: "select",
      placeholder: "All accessible sectors",
      options: sectors,
      value: draft.sectorId,
      onChange: (value) =>
        patch({ sectorId: value, employeeIds: [] }),
      icon: "heroicons:building-office",
    },
    {
      key: "employeeIds",
      label: "Employees",
      icon: "heroicons:users",
      render: ({ inputId }) => (
        <Select
          inputId={inputId}
          instanceId={inputId}
          className="global-filter-select"
          classNamePrefix="global-filter-select"
          options={employeeOptions}
          value={employeeOptions.filter((option) =>
            draft.employeeIds.includes(option.value)
          )}
          onChange={(input) =>
            patch({ employeeIds: (input || []).map((option) => option.value) })
          }
          isMulti
          isSearchable
          isClearable
          isLoading={employeeLoading}
          closeMenuOnSelect={false}
          styles={multiselectStyles}
          menuPortalTarget={
            typeof document !== "undefined" ? document.body : undefined
          }
          placeholder={
            draft.sectorId
              ? "All employees in the sector"
              : "Search employees"
          }
          noOptionsMessage={() => "No available employees"}
        />
      ),
    },
    {
      key: "dateRange",
      label: "Date range",
      render: ({ inputId }) => (
        <span className="attendance-history-date-range">
          <input
            id={`${inputId}-from`}
            type="date"
            aria-label="From date"
            value={draft.dateFrom || ""}
            max={draft.dateTo || undefined}
            onChange={(event) => patch({ dateFrom: event.target.value })}
          />
          <span aria-hidden="true">→</span>
          <input
            id={`${inputId}-to`}
            type="date"
            aria-label="To date"
            value={draft.dateTo || ""}
            min={draft.dateFrom || undefined}
            onChange={(event) => patch({ dateTo: event.target.value })}
          />
        </span>
      ),
    },
    {
      key: "punchSource",
      label: "Punch source",
      type: "select",
      placeholder: "All sources",
      value: draft.punchSource,
      onChange: (value) => patch({ punchSource: value }),
      options: [
        { value: "biometric", label: "Biometric" },
        { value: "manual", label: "Manual" },
        { value: "self", label: "Self punch" },
        { value: "api", label: "API" },
        { value: "transfer", label: "Transfer" },
      ],
    },
    {
      key: "editKind",
      label: "Manual edit kind",
      type: "select",
      placeholder: "All edits",
      value: draft.editKind,
      onChange: (value) => patch({ editKind: value || "all" }),
      options: [
        { value: "request", label: "Request based" },
        { value: "direct", label: "Direct manual" },
      ],
    },
    {
      key: "editStatus",
      label: "Edit status",
      type: "select",
      placeholder: "Any status",
      value: draft.editStatus,
      onChange: (value) => patch({ editStatus: value }),
      options: [
        { value: "pending", label: "Pending" },
        { value: "approved", label: "Approved" },
        { value: "rejected", label: "Rejected" },
      ],
    },
    {
      key: "leaveTypeId",
      label: "Leave type",
      type: "select",
      placeholder: "All leave types",
      value: draft.leaveTypeId,
      onChange: (value) => patch({ leaveTypeId: value }),
      options: leaveTypes,
    },
    {
      key: "leaveStatus",
      label: "Leave status",
      type: "select",
      placeholder: "Any status",
      value: draft.leaveStatus,
      onChange: (value) => patch({ leaveStatus: value }),
      options: [
        { value: "pending", label: "Pending" },
        { value: "approved", label: "Approved" },
        { value: "declined", label: "Declined" },
        { value: "rejected", label: "Rejected" },
      ],
    },
    {
      key: "absenceMode",
      label: "Absence detail",
      type: "select",
      value: draft.absenceMode,
      onChange: (value) => patch({ absenceMode: value || "with_gaps" }),
      options: [
        { value: "with_gaps", label: "Absent + no-record days" },
        { value: "explicit", label: "Recorded absences only" },
      ],
    },
    {
      key: "officeStart",
      label: "Office start",
      type: "time",
      value: draft.officeStart,
      onChange: (value) => patch({ officeStart: value }),
    },
    {
      key: "toleranceMinutes",
      label: "Tolerance (min)",
      type: "number",
      value: draft.toleranceMinutes,
      onChange: (value) => patch({ toleranceMinutes: value }),
    },
    {
      key: "sections",
      label: "Data sections",
      render: () => (
        <div
          className="attendance-history-section-picker"
          role="group"
          aria-label="Data sections to include"
        >
          {SECTIONS.map((section) => (
            <label
              key={section.key}
              className="attendance-history-check"
              title={`${section.label} — ${section.hint}`}
            >
              <input
                type="checkbox"
                checked={Boolean(draft.sections?.[section.key])}
                onChange={() => toggleSection(section.key)}
              />
              <span className="attendance-history-check-text">
                {section.label}
              </span>
            </label>
          ))}
        </div>
      ),
    },
  ];
}
