import { Dialog } from "@headlessui/react";
import Select from "react-select";
import { deviceName, text } from "../deviceFields";

// approval dialog-এর sector নির্বাচন ও validation 메시지를 দেখায়。
export default function DeviceApprovalDialog({
  row,
  sectors,
  sector,
  onChange,
  onClose,
  onContinue,
  error,
  choiceError,
  onRetry,
}) {
  return (
    <Dialog open onClose={onClose} className="device-approval-dialog">
      <div className="device-approval-backdrop" aria-hidden="true" />
      <div className="device-approval-container">
        <Dialog.Panel className="device-approval-panel">
          <Dialog.Title>Assign sector before approval</Dialog.Title>
          <Dialog.Description>
            {row.deviceType === "zkteco"
              ? "Each sector can have only one approved ZKTeco machine."
              : "Smartphones can share a sector. Choose a sector before approval."}
          </Dialog.Description>
          <div className="device-approval-identity">
            <strong>{deviceName(row)}</strong>
            <span>{text(row.deviceIdentifier)}</span>
          </div>
          <label htmlFor="device-approval-sector">Sector *</label>
          <Select
            inputId="device-approval-sector"
            instanceId="device-approval-sector"
            className="global-filter-select"
            classNamePrefix="global-filter-select"
            options={sectors}
            value={sector}
            onChange={onChange}
            isSearchable
            isClearable
            placeholder="Select sector"
            noOptionsMessage={() => "No sectors available"}
          />
          {choiceError && (
            <div className="employee-error" role="alert">
              {choiceError}
              <button type="button" onClick={onRetry}>
                Retry sectors
              </button>
            </div>
          )}
          {error && (
            <p role="alert" className="employee-field-error">
              {error}
            </p>
          )}
          <footer>
            <button type="button" className="employee-button" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="employee-button primary"
              disabled={!sector}
              onClick={onContinue}
            >
              Continue
            </button>
          </footer>
        </Dialog.Panel>
      </div>
    </Dialog>
  );
}
