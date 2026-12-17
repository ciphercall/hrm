import React, { useId } from "react";
import ReactSelect from "react-select";
import Icon from "@/components/ui/Icon";
import "./GlobalFilters.css";
import { getInputPlaceholder } from "./inputPlaceholder";

// Each field supplies its label, controlled value, onChange and optional options.
const GlobalFilters = ({
  title = "Filters",
  fields = [],
  columns,
  onSearch,
  onReset,
  onRefresh,
  loading = false,
  actions,
}) => {
  const id = useId();
  const fieldColumns = Math.max(1, Math.min(columns || 6, fields.length || 1));
  return (
    <section className="global-filters" aria-label={title}>
      <header className="global-filters-heading">
        <span className="global-filters-symbol">
          <Icon icon="heroicons:adjustments-horizontal" />
        </span>
        <h5>{title}</h5>
        <span className="global-filters-caption">Refine your results</span>
        {onRefresh && (
          <button
            type="button"
            className="global-filters-refresh"
            onClick={onRefresh}
            disabled={loading}
            aria-label={loading ? "Refreshing data" : "Refresh data"}
            title="Refresh data"
          >
            <Icon
              icon="heroicons:arrow-path"
              className={loading ? "animate-spin" : ""}
            />
          </button>
        )}
      </header>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!loading) onSearch?.();
        }}
      >
        <div
          className="global-filters-fields"
          style={{ "--filter-columns": fieldColumns }}
        >
          {fields.map((field, index) => {
            const inputId = `${id}-${field.key || index}`;
            const selectOptions = [
              { value: "", label: field.placeholder || "All" },
              ...(field.options || []).filter(
                (option) => String(option.value) !== ""
              ),
            ];
            return (
              <div className="global-filters-field" key={field.key || index}>
                <label htmlFor={inputId}>{field.label}</label>
                <div className="global-filters-control">
                  {field.icon && (
                    <Icon
                      icon={field.icon}
                      className="global-filters-field-icon"
                    />
                  )}
                  {field.render ? (
                    field.render({ inputId })
                  ) : field.type === "select" ? (
                    <ReactSelect
                      inputId={inputId}
                      instanceId={inputId}
                      className="global-filter-select"
                      classNamePrefix="global-filter-select"
                      options={selectOptions}
                      value={
                        selectOptions.find(
                          (option) =>
                            String(option.value) === String(field.value ?? "")
                        ) || null
                      }
                      onChange={(option) =>
                        field.onChange(String(option?.value ?? ""))
                      }
                      placeholder={field.placeholder || "All"}
                      isSearchable
                      isClearable={Boolean(field.value)}
                      isDisabled={field.disabled}
                      noOptionsMessage={() => "No matching options"}
                    />
                  ) : (
                    <input
                      id={inputId}
                      type={field.type || "text"}
                      placeholder={getInputPlaceholder({
                        label: field.label,
                        type: field.type || "text",
                        placeholder: field.placeholder,
                      })}
                      value={field.value ?? ""}
                      disabled={field.disabled}
                      min={field.min}
                      max={field.max}
                      onChange={(event) => field.onChange(event.target.value)}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
        <footer className="global-filters-actions">
          <button
            type="button"
            className="global-filters-reset"
            onClick={onReset}
            disabled={loading}
          >
            <Icon icon="heroicons:arrow-path" />
            Reset filters
          </button>
          <button
            type="submit"
            className="global-filters-search"
            disabled={loading}
          >
            <Icon
              icon={
                loading ? "heroicons:arrow-path" : "heroicons:magnifying-glass"
              }
              className={loading ? "animate-spin" : ""}
            />
            {loading ? "Searching…" : "Search"}
          </button>
          {actions && (
            <div className="global-filters-extra-actions">{actions}</div>
          )}
        </footer>
      </form>
    </section>
  );
};
export default GlobalFilters;
