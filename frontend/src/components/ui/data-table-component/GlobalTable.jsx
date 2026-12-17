import SearchableNativeSelect from "@/components/ui/SearchableNativeSelect";
import React, { useEffect, useMemo, useRef, useState } from "react";
import "./GlobalTable.css";
import { getColumnTotals } from "./columnTotals";

const GlobalTable = ({
  title,
  description,
  hideBannerHeading = false,
  bannerCenter,
  summary,
  columnTotals,
  showColumnTotals = false,
  columns,
  data = [],
  totalRows = data.length,
  currentPage = 1,
  rowsPerPage = 50,
  rowsPerPageOptions = [50, 100, 150, 200],
  onPageChange,
  onRowsPerPageChange,
  expandableRowsComponent: Expanded,
  getRowLabel = (row) => `Record #${row.id ?? ""}`,
  loading = false,
  skeletonRows = 5,
  emptyMessage = "No records found.",
  horizontalEdgeControl = false,
  rowClassName,
  pagination = true,
}) => {
  const pageSizeId = React.useId();
  const scrollRef = useRef(null);
  const tableRef = useRef(null);
  const totalsRef = useRef(null);
  const [columnWidths, setColumnWidths] = useState([]);
  const [totalCellStyles, setTotalCellStyles] = useState([]);
  const [scrollDirection, setScrollDirection] = useState("right");
  const scrollToEdge = (direction = scrollDirection) => {
    const element = scrollRef.current;
    if (!element) return;
    const maximum = element.scrollWidth - element.clientWidth;
    if (maximum <= 0) return;
    element.scrollTo({
      left: direction === "left" ? 0 : maximum,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  };
  const [sort, setSort] = useState(null);
  const [expanded, setExpanded] = useState(new Set());
  const [localPage, setLocalPage] = useState(1);
  const [localLimit, setLocalLimit] = useState(rowsPerPage);
  const server = Boolean(onPageChange);
  const page = server ? currentPage : localPage;
  const limit = server ? rowsPerPage : localLimit;
  const count = server ? totalRows : data.length;
  const pages = Math.max(1, Math.ceil(count / limit));
  useEffect(() => {
    if (!server && page > pages) setLocalPage(pages);
  }, [server, page, pages]);
  const previousPagination = useRef({ page, limit });
  useEffect(() => {
    const previous = previousPagination.current;
    previousPagination.current = { page, limit };
    if (previous.page === page && previous.limit === limit) return;
    // Reset vertical position while preserving the selected horizontal columns.
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
    tableRef.current?.scrollIntoView({
      block: "start",
      inline: "nearest",
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }, [page, limit]);
  const rows = useMemo(() => {
    const sorted = [...data];
    if (sort) {
      const selector = columns[sort.index].selector;
      sorted.sort(
        (a, b) =>
          String(selector(a) ?? "").localeCompare(
            String(selector(b) ?? ""),
            undefined,
            { numeric: true }
          ) * sort.direction
      );
    }
    if (!pagination) return sorted;
    return server ? sorted : sorted.slice((page - 1) * limit, page * limit);
  }, [data, columns, sort, server, page, limit, pagination]);
  const changePage = (next) =>
    server ? onPageChange(next) : setLocalPage(next);
  const totals = useMemo(
    () =>
      columnTotals ||
      (showColumnTotals ? getColumnTotals(columns, rows) : null),
    [columnTotals, showColumnTotals, columns, rows]
  );
  useEffect(() => {
    if (!totals) return;
    const table = scrollRef.current?.querySelector("table");
    if (!table) return;
    const measure = () => {
      setColumnWidths(
        Array.from(
          table.tHead?.rows[0]?.cells || [],
          (cell) => cell.getBoundingClientRect().width
        )
      );
      const cells =
        table.querySelector(".global-table-record")?.cells ||
        table.querySelector("thead tr")?.cells ||
        [];
      setTotalCellStyles(
        Array.from(cells, (cell) => {
          const style = getComputedStyle(cell);
          return {
            paddingLeft: style.paddingLeft,
            paddingRight: style.paddingRight,
            textAlign: style.textAlign,
          };
        })
      );
      if (totalsRef.current) {
        const padding = getComputedStyle(scrollRef.current);
        totalsRef.current.style.paddingLeft = padding.paddingLeft;
        totalsRef.current.style.paddingRight = padding.paddingRight;
        totalsRef.current.style.marginRight = `${scrollRef.current.offsetWidth - scrollRef.current.clientWidth}px`;
        totalsRef.current.scrollLeft = scrollRef.current.scrollLeft;
      }
    };
    const observer = new ResizeObserver(measure);
    observer.observe(table);
    measure();
    return () => observer.disconnect();
  }, [Boolean(totals), columns]);
  const toggleRow = (key) =>
    setExpanded((previous) => {
      const next = new Set(previous);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
  const renderEdgeButton = (direction) => (
    <button
      type="button"
      className={`global-table-scroll-edge is-${direction}`}
      onClick={() => scrollToEdge(direction)}
      aria-label={`Scroll table to ${direction} end`}
      title={`Scroll to ${direction} end`}
    >
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path
          d={
            direction === "left"
              ? "M19 12H5M11 6l-6 6 6 6"
              : "M5 12h14M13 6l6 6-6 6"
          }
        />
      </svg>
    </button>
  );
  const edgeButton = horizontalEdgeControl && renderEdgeButton(scrollDirection);
  const showHeading = !hideBannerHeading;
  return (
    <section
      ref={tableRef}
      className={`global-table ${loading ? "is-loading" : ""} ${totals ? "has-column-totals" : ""}`}
      aria-label={title || "Data table"}
      aria-busy={loading}
    >
      <header
        className={`global-table-banner${bannerCenter ? " has-banner-center" : ""}${showHeading ? "" : " no-banner-heading"}`}
      >
        {showHeading && (
          <div>
            <span className="global-table-eyebrow">Directory</span>
            <h5>{title}</h5>
            {description && <p>{description}</p>}
          </div>
        )}
        {bannerCenter && (
          <div className="global-table-banner-center">{bannerCenter}</div>
        )}
        <div className="global-table-count-actions">
          <div className="global-table-count">
            <strong>
              {loading && !data.length ? "—" : count.toLocaleString()}
            </strong>
            <span>Total records</span>
          </div>
          {!summary && edgeButton}
        </div>
      </header>
      <div className="global-table-loading-track" aria-hidden="true">
        {loading && <span />}
      </div>
      <span className="sr-only" role="status">
        {loading ? (data.length ? "Updating records" : "Loading records") : ""}
      </span>
      {summary && (
        <div
          className={`global-table-summary${horizontalEdgeControl ? " has-scroll-edge" : ""}`}
        >
          {summary}
          {edgeButton}
        </div>
      )}
      <div
        className="global-table-scroll"
        ref={scrollRef}
        aria-busy={loading}
        onScroll={(event) => {
          const element = event.currentTarget;
          if (totalsRef.current)
            totalsRef.current.scrollLeft = element.scrollLeft;
          if (!horizontalEdgeControl) return;
          const maximum = element.scrollWidth - element.clientWidth;
          if (maximum <= 0) return;
          if (element.scrollLeft >= maximum - 2) setScrollDirection("left");
          else if (element.scrollLeft <= 2) setScrollDirection("right");
        }}
      >
        <table>
          <thead>
            <tr>
              {Expanded && (
                <th className="global-table-expand">
                  <span className="sr-only">Details</span>
                </th>
              )}
              {columns.map((column, index) => (
                <th
                  key={index}
                  className={column.sticky ? "global-table-sticky-column" : ""}
                  title={column.headerTitle || column.name}
                  aria-sort={
                    sort?.index === index
                      ? sort.direction === 1
                        ? "ascending"
                        : "descending"
                      : undefined
                  }
                  style={{
                    minWidth: column.minWidth,
                    width: column.width,
                    ...(column.sticky
                      ? {
                          position: "sticky",
                          left: column.stickyLeft || 0,
                          zIndex: 12,
                        }
                      : {}),
                  }}
                >
                  {column.header !== undefined ? (
                    column.header
                  ) : column.sortable && column.selector ? (
                    <button
                      type="button"
                      title={column.headerTitle || column.name}
                      disabled={loading}
                      onClick={() =>
                        setSort({
                          index,
                          direction:
                            sort?.index === index ? -sort.direction : 1,
                        })
                      }
                    >
                      {column.name}
                      <span>
                        {sort?.index === index
                          ? sort.direction === 1
                            ? "↑"
                            : "↓"
                          : "↕"}
                      </span>
                    </button>
                  ) : (
                    column.name
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody inert={loading && rows.length ? "" : undefined}>
            {loading && rows.length === 0 ? (
              Array.from(
                {
                  length: pagination
                    ? Math.min(limit, Math.max(1, skeletonRows))
                    : Math.max(1, skeletonRows),
                },
                (_, index) => (
                  <tr
                    key={`skeleton-${index}`}
                    className="global-table-skeleton-row"
                    aria-hidden="true"
                  >
                    {Expanded && (
                      <td>
                        <span className="global-table-skeleton global-table-skeleton-icon" />
                      </td>
                    )}
                    {columns.map((column, columnIndex) => (
                      <td key={columnIndex}>
                        <span
                          className="global-table-skeleton"
                          style={{ width: `${columnIndex % 2 ? 68 : 82}%` }}
                        />
                        <span className="global-table-skeleton global-table-skeleton-secondary" />
                      </td>
                    ))}
                  </tr>
                )
              )
            ) : rows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length + Boolean(Expanded)}
                  className="global-table-empty"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              rows.map((row, index) => {
                const key = row.id ?? index;
                return (
                  <React.Fragment key={key}>
                    <tr aria-hidden="true" className="global-table-spacer">
                      <td colSpan={columns.length + Boolean(Expanded)} />
                    </tr>
                    <tr
                      className={`global-table-record ${expanded.has(key) ? "is-expanded" : ""} ${rowClassName?.(row) || ""}`}
                    >
                      {Expanded && (
                        <td className="global-table-expand">
                          <button
                            type="button"
                            aria-label={
                              expanded.has(key)
                                ? "Collapse details"
                                : "Expand details"
                            }
                            aria-expanded={expanded.has(key)}
                            onClick={() => toggleRow(key)}
                          >
                            {expanded.has(key) ? "−" : "+"}
                          </button>
                        </td>
                      )}
                      {columns.map((column, columnIndex) => (
                        <td
                          key={columnIndex}
                          className={
                            column.sticky ? "global-table-sticky-column" : ""
                          }
                          style={{
                            minWidth: column.minWidth,
                            ...(column.sticky
                              ? {
                                  position: "sticky",
                                  left: column.stickyLeft || 0,
                                  zIndex: 2,
                                }
                              : {}),
                          }}
                        >
                          {column.cell
                            ? column.cell(row)
                            : column.format
                              ? column.format(row)
                              : (column.selector?.(row) ?? "—")}
                        </td>
                      ))}
                    </tr>
                    {Expanded && expanded.has(key) && (
                      <tr>
                        <td
                          colSpan={columns.length + 1}
                          className="global-table-details"
                        >
                          <div className="global-table-detail-heading">
                            <span>
                              ↳ Details for <strong>{getRowLabel(row)}</strong>
                            </span>
                            <button
                              type="button"
                              onClick={() => toggleRow(key)}
                            >
                              Collapse ↑
                            </button>
                          </div>
                          <Expanded data={row} />
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      {totals && (
        <div className="global-table-column-totals" ref={totalsRef}>
          <table
            aria-label="Column totals for this page"
            style={{
              width: columnWidths.length
                ? columnWidths.reduce((sum, width) => sum + width, 0)
                : "100%",
              tableLayout: "fixed",
            }}
          >
            <colgroup>
              {columnWidths.map((width, index) => (
                <col key={index} style={{ width }} />
              ))}
            </colgroup>
            <tbody>
              <tr>
                {Expanded && <td className="global-table-expand" />}
                {columns.map((column, index) => (
                  <td
                    key={index}
                    style={{
                      ...totalCellStyles[index + Boolean(Expanded)],
                      ...(column.sticky
                        ? {
                            position: "sticky",
                            left: column.stickyLeft || 0,
                            zIndex: 2,
                          }
                        : {}),
                    }}
                  >
                    {totals[index] != null ? (
                      Array.isArray(totals[index]) ? (
                        totals[index].map(({ label, value }, totalIndex) => (
                          <span
                            className="global-table-total-value"
                            key={totalIndex}
                          >
                            {label && `${label} `}
                            <strong>
                              {loading && !rows.length ? "—" : value}
                            </strong>
                          </span>
                        ))
                      ) : (
                        <strong>{totals[index]}</strong>
                      )
                    ) : index ===
                      columns.findIndex(
                        (column) =>
                          typeof column.name === "string" &&
                          !["Select", "SN", "ID"].includes(column.name)
                      ) ? (
                      <strong className="global-table-total-label">
                        Total<small>This page · {rows.length} rows</small>
                      </strong>
                    ) : null}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
      {pagination && (
        <footer className="global-table-footer">
          <div className="global-table-page-size">
            <label htmlFor={pageSizeId}>Rows per page</label>
            <SearchableNativeSelect
              id={pageSizeId}
              value={limit}
              disabled={loading}
              onChange={(event) => {
                const next = Number(event.target.value);
                if (server) onRowsPerPageChange?.(next, 1);
                else {
                  setLocalLimit(next);
                  setLocalPage(1);
                }
              }}
            >
              {Array.from(new Set([limit, ...rowsPerPageOptions]))
                .sort((a, b) => a - b)
                .map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
            </SearchableNativeSelect>
          </div>
          <span>
            {loading
              ? "Loading records…"
              : `${count ? (page - 1) * limit + 1 : 0}–${Math.min(page * limit, count)} of ${count}`}
          </span>
          <div className="global-table-pages">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => changePage(page - 1)}
            >
              ← Previous
            </button>
            <span>
              {page} / {pages}
            </span>
            <button
              type="button"
              disabled={page >= pages || loading}
              onClick={() => changePage(page + 1)}
            >
              Next →
            </button>
          </div>
        </footer>
      )}
    </section>
  );
};
export default GlobalTable;
