import React, { useMemo } from "react";
import {
  countByType,
  formatDateTime,
  normalizeBdPhone,
  recipientKey,
  recipientTypeLabel,
  recipientTypeOptions,
  renderPreview,
  segmentCount,
} from "../smsSendFields";

const PREVIEW_LIMIT = 3;

export default function SmsPreviewPanel({
  recipients = [],
  message = "",
  meta = null,
}) {
  const counts = useMemo(() => countByType(recipients), [recipients]);
  const invalidPhones = useMemo(
    () => recipients.filter((recipient) => !normalizeBdPhone(recipient.phone)),
    [recipients]
  );
  const segments = segmentCount(message);
  const previews = recipients.slice(0, PREVIEW_LIMIT);
  const hasMessage = message.trim().length > 0;

  return (
    <aside className="sms-send-preview" aria-label="Batch preview">
      <header className="sms-send-preview-head">
        <span className="employee-eyebrow">BATCH PREVIEW</span>
        <h2>Review before sending</h2>
        <p>Every recipient gets the same message.</p>
      </header>
      <dl className="sms-send-stats">
        <div>
          <dt>Recipients</dt>
          <dd>{recipients.length.toLocaleString()}</dd>
        </div>
        <div>
          <dt>Segments each</dt>
          <dd>{segments}</dd>
        </div>
        <div>
          <dt>Total segments</dt>
          <dd>{(recipients.length * segments).toLocaleString()}</dd>
        </div>
      </dl>
      <div className="sms-send-breakdown">
        {recipientTypeOptions.map((option) => (
          <span
            key={option.value}
            className="sms-send-breakdown-chip"
            data-type={option.value}
          >
            <strong>{counts[option.value] || 0}</strong>
            {option.label}
          </span>
        ))}
      </div>
      {invalidPhones.length > 0 && (
        <div className="sms-send-warning" role="status">
          <strong>
            {invalidPhones.length} recipient
            {invalidPhones.length === 1 ? "" : "s"} without a valid BD number
          </strong>
          <p>
            {invalidPhones
              .slice(0, 4)
              .map((recipient) => recipient.name || `#${recipient.id}`)
              .join(", ")}
            {invalidPhones.length > 4
              ? ` +${invalidPhones.length - 4} more`
              : ""}
          </p>
        </div>
      )}
      <div className="sms-send-bubbles">
        <h3>Message preview</h3>
        {previews.length === 0 ? (
          <p className="sms-send-empty-inline">
            Pick recipients to preview the batch.
          </p>
        ) : (
          <ol>
            {previews.map((recipient) => (
              <li key={recipientKey(recipient.type, recipient.id)}>
                <span className="sms-send-bubble-label">
                  {recipient.name || `#${recipient.id}`}
                  <small>{recipientTypeLabel(recipient.type)}</small>
                </span>
                <p className="sms-send-bubble">
                  {hasMessage
                    ? renderPreview(message, recipient)
                    : "Compose a message to see it here."}
                </p>
              </li>
            ))}
          </ol>
        )}
        {recipients.length > PREVIEW_LIMIT && (
          <p className="sms-send-bubble-more">
            +{(recipients.length - PREVIEW_LIMIT).toLocaleString()} more get the
            same message
          </p>
        )}
      </div>
      {meta && (meta.dealersSyncedAt || meta.vendorsSyncedAt) && (
        <div className="sms-send-synced">
          {meta.dealersSyncedAt && (
            <span>Dealers synced · {formatDateTime(meta.dealersSyncedAt)}</span>
          )}
          {meta.vendorsSyncedAt && (
            <span>Vendors synced · {formatDateTime(meta.vendorsSyncedAt)}</span>
          )}
        </div>
      )}
    </aside>
  );
}
