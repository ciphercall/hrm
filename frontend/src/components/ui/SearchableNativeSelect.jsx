import React, {
  forwardRef,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import ReactSelect from "react-select";
import { Portal } from "@headlessui/react";
import "./SearchableNativeSelect.css";

// Keep a real select as the form bridge so existing event handlers, register refs,
// browser validation and FormData retain their native select behavior.
const SearchableNativeSelect = forwardRef(function SearchableNativeSelect(
  {
    children,
    className = "",
    style,
    id,
    onChange,
    onBlur,
    onInvalid,
    onFocus,
    formatOptionLabel,
    autoFocus,
    disabled,
    readOnly,
    readonly,
    multiple,
    placeholder,
    ...props
  },
  forwardedRef
) {
  const generatedId = useId();
  const inputId = id || `searchable-${generatedId}`;
  const nativeRef = useRef(null);
  const searchRef = useRef(null);
  const [inDialog, setInDialog] = useState(false);
  const [portalTarget, setPortalTarget] = useState(null);
  const [snapshot, setSnapshot] = useState({
    options: [],
    selected: [],
    disabled: false,
    label: "",
  });

  const synchronize = () => {
    const element = nativeRef.current;
    if (!element) return;
    const next = {
      options: Array.from(element.options, (option) => ({
        value: option.value,
        label: option.text,
        isDisabled:
          option.disabled ||
          (option.parentElement.tagName === "OPTGROUP" &&
            option.parentElement.disabled),
      })),
      selected: Array.from(element.selectedOptions, (option) => option.value),
      disabled: element.matches(":disabled") || Boolean(readOnly || readonly),
      label: id
        ? document.querySelector(`label[for="${CSS.escape(id)}"]`)
            ?.textContent || ""
        : "",
    };
    setSnapshot((previous) =>
      JSON.stringify(previous) === JSON.stringify(next) ? previous : next
    );
  };

  useLayoutEffect(() => {
    synchronize();
    setInDialog(Boolean(nativeRef.current?.closest('[role="dialog"]')));
  });
  useLayoutEffect(() => {
    const element = nativeRef.current;
    const observer = new MutationObserver(synchronize);
    observer.observe(element, {
      subtree: true,
      childList: true,
      attributes: true,
      characterData: true,
    });
    for (
      let ancestor = element.parentElement;
      ancestor;
      ancestor = ancestor.parentElement
    ) {
      if (ancestor.tagName === "FIELDSET")
        observer.observe(ancestor, {
          attributes: true,
          attributeFilter: ["disabled"],
        });
    }
    const form = element.form;
    const reset = () => requestAnimationFrame(synchronize);
    form?.addEventListener("reset", reset);
    return () => {
      observer.disconnect();
      form?.removeEventListener("reset", reset);
    };
  }, [readOnly, readonly, id]);

  const selectedOptions = snapshot.options.filter((option) =>
    snapshot.selected.includes(option.value)
  );
  const emptyOption = snapshot.options.find((option) => option.value === "");
  return (
    <div className={`searchable-native-select ${className}`} style={style}>
      <select
        {...props}
        id={`${inputId}-native`}
        ref={(element) => {
          nativeRef.current = element;
          if (typeof forwardedRef === "function") forwardedRef(element);
          else if (forwardedRef) forwardedRef.current = element;
        }}
        disabled={disabled}
        multiple={multiple}
        tabIndex={-1}
        aria-hidden="true"
        className="searchable-native-select-bridge"
        onChange={(event) => {
          synchronize();
          onChange?.(event);
        }}
        onBlur={onBlur}
        onFocus={(event) => {
          searchRef.current?.focus();
          onFocus?.(event);
        }}
        onInvalid={(event) => {
          event.preventDefault();
          searchRef.current?.focus();
          onInvalid?.(event);
        }}
      >
        {children}
      </select>
      {inDialog && (
        <Portal>
          <div ref={setPortalTarget} />
        </Portal>
      )}
      <ReactSelect
        ref={searchRef}
        inputId={inputId}
        instanceId={inputId}
        autoFocus={autoFocus}
        classNamePrefix="searchable-native"
        isSearchable
        isMulti={Boolean(multiple)}
        isDisabled={snapshot.disabled}
        isOptionDisabled={(option) => option.isDisabled}
        formatOptionLabel={formatOptionLabel}
        options={snapshot.options.filter(
          (option) => !(option.value === "" && option.isDisabled)
        )}
        value={
          multiple
            ? selectedOptions
            : selectedOptions[0]?.value === "" && emptyOption?.isDisabled
              ? null
              : selectedOptions[0] || null
        }
        placeholder={placeholder || emptyOption?.label || "Select option"}
        aria-label={
          props["aria-label"] ||
          snapshot.label ||
          placeholder ||
          "Select option"
        }
        aria-labelledby={props["aria-labelledby"]}
        aria-describedby={props["aria-describedby"]}
        aria-invalid={props["aria-invalid"]}
        aria-required={props.required}
        menuPortalTarget={
          inDialog
            ? portalTarget
            : typeof document !== "undefined"
              ? document.body
              : undefined
        }
        menuPosition="fixed"
        menuPlacement="auto"
        styles={{ menuPortal: (base) => ({ ...base, zIndex: 100000 }) }}
        noOptionsMessage={() => "No matching options"}
        onChange={(choice) => {
          const element = nativeRef.current;
          if (multiple) {
            const values = (choice || []).map((option) => option.value);
            Array.from(element.options).forEach((option) => {
              option.selected = values.includes(option.value);
            });
          } else element.value = choice?.value ?? "";
          element.dispatchEvent(new Event("change", { bubbles: true }));
          synchronize();
        }}
        onBlur={() =>
          nativeRef.current?.dispatchEvent(
            new FocusEvent("focusout", { bubbles: true })
          )
        }
      />
    </div>
  );
});

export default SearchableNativeSelect;
