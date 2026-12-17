import React from "react";
import GlobalFilters from "@/components/ui/GlobalFilters";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import { formatFilterDate } from "./circularReportFields";

// Circular search controls, date filters, reset, refresh, and print toggle দেখায়।
export default function CircularFilters({ model }) {
  return (
    <GlobalFilters
      title="Find circulars"
      loading={model.loading}
      onRefresh={model.refreshTable}
      fields={[
        {
          key: "cId",
          label: "Circular ID",
          icon: "heroicons:hashtag",
          placeholder: "Enter circular ID",
          value: model.cId,
          onChange: model.setCId,
        },
        {
          key: "name",
          label: "Circular name",
          icon: "heroicons:magnifying-glass",
          placeholder: "Search by name",
          value: model.filterCName,
          onChange: model.setFilterCName,
        },
        {
          key: "department",
          label: "Department",
          type: "select",
          placeholder: "All departments",
          value: model.department?.value,
          options: model.departments,
          onChange: (value) =>
            model.setDepartment(
              model.departments.find((item) => String(item.value) === value) ||
                null
            ),
        },
        {
          key: "status",
          label: "Status",
          type: "select",
          placeholder: "All statuses",
          value: model.filterStatus,
          options: [
            { label: "Published", value: "published" },
            { label: "Pending", value: "Pending" },
            { label: "Closed", value: "closed" },
          ],
          onChange: model.setFilterStatus,
        },
        {
          key: "start",
          label: "From date",
          type: "date",
          value: formatFilterDate(model.start),
          onChange: (value) => model.setStart(value || null),
        },
        {
          key: "end",
          label: "To date",
          type: "date",
          value: formatFilterDate(model.end),
          onChange: (value) => model.setEnd(value || null),
        },
      ]}
      onSearch={model.search}
      onReset={model.reset}
      actions={
        <Renderer permissions={[permissions.circular.print]}>
          <button
            type="button"
            className={
              "global-filters-link " +
              (model.showPrintViewer
                ? "global-filters-close-print"
                : "global-filters-print")
            }
            onClick={() => model.setShowPrintViewer((value) => !value)}
            aria-pressed={model.showPrintViewer}
          >
            <Icon
              icon={
                model.showPrintViewer ? "heroicons:x-mark" : "heroicons:printer"
              }
            />
            <span>
              {model.showPrintViewer ? "Close Print" : "Print Viewer"}
            </span>
          </button>
        </Renderer>
      }
    />
  );
}
