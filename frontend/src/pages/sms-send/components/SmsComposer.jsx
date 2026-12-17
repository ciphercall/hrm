import React, { useEffect, useId, useRef, useState } from "react";
import {
  characterCount,
  MESSAGE_SEGMENT_LENGTH,
  segmentCount,
} from "../smsSendFields";

const placeholders = [
  { token: "{name}", label: "Name" },
  { token: "{code}", label: "Code" },
  { token: "{phone}", label: "Phone" },
];

const languages = [
  {
    value: "en",
    label: "English",
    hint: "English copy — the preview shows the text as typed.",
  },
  {
    value: "bn",
    label: "বাংলা",
    hint: "Bangla copy — the preview shows the text as typed.",
  },
];

export default function SmsComposer({
  message = "",
  onMessageChange,
  disabled = false,
}) {
  const fieldId = useId();
  const areaRef = useRef(null);
  const caret = useRef(null);
  const [language, setLanguage] = useState("en");

  useEffect(() => {
    if (caret.current == null) return;
    const area = areaRef.current;
    const position = caret.current;
    caret.current = null;
    if (!area) return;
    area.focus();
    area.setSelectionRange(position, position);
  }, [message]);

  const insert = (token) => {
    if (disabled) return;
    const area = areaRef.current;
    const start = area?.selectionStart ?? message.length;
    const end = area?.selectionEnd ?? message.length;
    caret.current = start + token.length;
    onMessageChange(`${message.slice(0, start)}${token}${message.slice(end)}`);
  };

  const length = characterCount(message);
  const segments = segmentCount(message);
  const activeLanguage =
    languages.find((option) => option.value === language) || languages[0];

  return (
    <div className="sms-send-composer">
      <div className="employee-form-field">
        <label htmlFor={fieldId}>Message *</label>
        <textarea
          id={fieldId}
          ref={areaRef}
          rows={6}
          value={message}
          disabled={disabled}
          placeholder="Enter the message sent to every selected recipient"
          onChange={(event) => onMessageChange(event.target.value)}
        />
      </div>
      <div className="sms-send-composer-meta">
        <span className="sms-send-count">
          {length.toLocaleString()} characters · {segments} segment
          {segments === 1 ? "" : "s"}
        </span>
        <span className="sms-send-count-hint">
          {MESSAGE_SEGMENT_LENGTH} characters per segment
        </span>
      </div>
      <div className="sms-send-placeholders">
        <span>Insert placeholder</span>
        {placeholders.map((placeholder) => (
          <button
            key={placeholder.token}
            type="button"
            className="sms-send-placeholder"
            onClick={() => insert(placeholder.token)}
            disabled={disabled}
          >
            <code>{placeholder.token}</code>
            {placeholder.label}
          </button>
        ))}
      </div>
      <div className="sms-send-language">
        <span>Message language</span>
        <div
          className="sms-send-language-toggle"
          role="group"
          aria-label="Message language"
        >
          {languages.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={language === option.value}
              className={language === option.value ? "is-active" : ""}
              onClick={() => setLanguage(option.value)}
              disabled={disabled}
            >
              {option.label}
            </button>
          ))}
        </div>
        <p>{activeLanguage.hint}</p>
      </div>
    </div>
  );
}
