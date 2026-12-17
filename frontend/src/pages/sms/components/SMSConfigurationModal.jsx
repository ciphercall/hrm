import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import Icon from "@/components/ui/Icon";
import Modal from "@/components/ui/Modal";
import Textinput from "@/components/ui/Textinput";
import Textarea from "@/components/ui/Textarea";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import SMSService from "@/services/SMSService";

// Blank form value নতুন config-এ এবং record-এর value edit form-এ বসায়।
const initialForm = () => ({
  apiKey: "",
  language: "",
  type: "",
  url: "",
  headerTxtEn: "",
  headerTxtBn: "",
  footerTxtEn: "",
  footerTxtBn: "",
});
const typeOptions = [
  { label: "Onboarding Messages", value: "Onboarding Messages" },
  { label: "Recruitment Messages", value: "Recruitment Messages" },
  {
    label: "Leave and Attendance Messages",
    value: "Leave and Attendance Messages",
  },
];

// Modal form থেকে SMS configuration create/update করে success বা validation error দেখায়।
function SMSConfigurationModal({ open, onClose, record, onSaved }) {
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!open) return;
    setError("");
    setForm(
      record
        ? Object.fromEntries(
            Object.keys(initialForm()).map((key) => [key, record[key] ?? ""])
          )
        : initialForm()
    );
  }, [open, record]);
  const update = (key) => (event) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));
  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    const payload = new FormData();
    Object.entries(form).forEach(([key, value]) => payload.append(key, value));
    payload.append("senderId", record?.senderId || "2");
    if (record) payload.append("_method", "PATCH");
    try {
      const service = new SMSService();
      if (record) await service.update(record.id, payload);
      else await service.create(payload);
      toast.success(
        record ? "SMS configuration updated." : "SMS configuration added."
      );
      onClose();
      await onSaved();
    } catch (err) {
      const validation = err?.response?.data?.errors;
      const validationText =
        validation && typeof validation === "object"
          ? Object.values(validation).flat().join(" ")
          : "";
      setError(
        validationText ||
          err?.response?.data?.message ||
          `Unable to ${record ? "update" : "create"} the SMS configuration.`
      );
      toast.error(
        `Failed to ${record ? "update" : "create"} SMS configuration.`
      );
    } finally {
      setSaving(false);
    }
  };
  return (
    <Modal
      title={record ? "Edit SMS configuration" : "Add SMS configuration"}
      activeModal={open}
      setActiveModal={onClose}
      onClose={onClose}
      centered
      scrollContent
      hideTrigger
      className="max-w-3xl sms-config-modal"
      themeClass="sms-config-modal-heading"
    >
      <form className="sms-create-form" onSubmit={save}>
        <div className="sms-modal-intro">
          <span>
            <Icon icon="heroicons:chat-bubble-left-right" />
          </span>
          <p>
            Configure the gateway connection and the English and Bangla message
            templates.
          </p>
        </div>
        <section className="sms-config-section">
          <header>
            <strong>Gateway settings</strong>
            <span>Connection and message category</span>
          </header>
          <div className="sms-create-grid sms-gateway-grid">
            <Textinput
              label="API Key"
              placeholder="Enter the SMS gateway API key"
              value={form.apiKey}
              onChange={update("apiKey")}
              required
            />
            <Textinput
              label="Gateway URL"
              placeholder="https://…"
              value={form.url}
              onChange={update("url")}
              required
            />
            <Select
              label="Language"
              value={form.language}
              onChange={update("language")}
              options={[
                { label: "English", value: "English" },
                { label: "Bangla", value: "Bangla" },
              ]}
              required
            />
            <Select
              label="Message type"
              value={form.type}
              onChange={update("type")}
              options={typeOptions}
              required
            />
          </div>
        </section>
        <section className="sms-config-section">
          <header>
            <strong>Message templates</strong>
            <span>Headers and footers sent with messages</span>
          </header>
          <div className="sms-create-grid sms-template-grid">
            <Textarea
              label="Header text (English)"
              placeholder="Enter the English SMS header"
              value={form.headerTxtEn}
              onChange={update("headerTxtEn")}
              required
            />
            <Textarea
              label="Header text (Bangla)"
              placeholder="Enter the Bangla SMS header"
              value={form.headerTxtBn}
              onChange={update("headerTxtBn")}
            />
            <Textarea
              label="Footer text (English)"
              placeholder="Enter the English SMS footer"
              value={form.footerTxtEn}
              onChange={update("footerTxtEn")}
              required
            />
            <Textarea
              label="Footer text (Bangla)"
              placeholder="Enter the Bangla SMS footer"
              value={form.footerTxtBn}
              onChange={update("footerTxtBn")}
            />
          </div>
        </section>
        {error && (
          <p role="alert" className="employee-error">
            {error}
          </p>
        )}
        <div className="sms-modal-actions">
          <button
            type="button"
            className="global-filters-reset"
            onClick={onClose}
            disabled={saving}
          >
            Cancel
          </button>
          <Button
            type="submit"
            className="btn-primary"
            isLoading={saving}
            disabled={saving}
          >
            {record ? "Save changes" : "Create SMS setting"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export default SMSConfigurationModal;
