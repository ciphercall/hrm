import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dayjs from "dayjs";
import { useSelector } from "react-redux";
import AuthorizationService from "@/services/AuthorizationService";
import EmployeeFacilityService from "@/services/EmployeeFacilityService";
import EmployeeService from "@/services/EmployeeService";
import SectorService, { sectorLabel } from "@/services/SectorService";
import { sectorLabelOf } from "../../../utils/sectorDisplay.js";
import UpdateEmployeeFacilityStatus from "@/components/encaps/employeefacilities/UpdateEmployeeFacilityStatus";
import FacilityActionMenu from "@/components/encaps/employeefacilities/FacilityActionMenu";
import EmployeeFacilityNoteCell from "../components/EmployeeFacilityNoteCell";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import {
  actorName,
  dateLabel,
  employeeName,
  money,
  statusOptions,
  value,
} from "../facilityFields";
import { employeeFacilityContent } from "../config/content";

const defaultFilters = () => ({
  sector: "",
  employee: "",
  status: "",
  start: "",
  end: dayjs().format("YYYY-MM-DD"),
});

/** Filter, list data, permission, selection এবং bulk status state সামলায়। */
export default function useEmployeeFacilities() {
  const [zones, setZones] = useState([]);
  const [filters, setFilters] = useState(defaultFilters);
  const [query, setQuery] = useState(() => ({
    filters: defaultFilters(),
    page: 1,
    limit: 50,
  }));
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [print, setPrint] = useState(false);
  const [employees, setEmployees] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [choicesError, setChoicesError] = useState("");
  const [choicesRetry, setChoicesRetry] = useState(0);
  const [selected, setSelected] = useState([]);
  const [bulkOpen, setBulkOpen] = useState(false);
  const pending = useRef([]);
  const { user } = useSelector((state) => state.auth);
  const canApprove = new AuthorizationService(user || null).canRender(
    [permissions.employeeFacility.approved],
    user?.permissions || []
  );

  // Refresh একই query আবার বসিয়ে data effect চালায়, বর্তমান filter-গুলো অক্ষত রাখে।
  const refresh = useCallback(
    () => setQuery((current) => ({ ...current })),
    []
  );

  // Employee ও sector filter option আনে এবং আংশিক ব্যর্থ হলে retry-র বার্তা রাখে।
  useEffect(() => {
    let active = true;
    Promise.allSettled([
      new EmployeeService().getEmpList(),
      new SectorService().getAll(),
    ]).then((results) => {
      if (!active) return;
      if (results[0].status === "fulfilled") {
        setEmployees(
          (results[0].value || []).map((row) => ({
            value: String(row.id),
            label: `${[row.first_name, row.last_name].filter(Boolean).join(" ")} (${row.emp_id || row.id})`,
          }))
        );
      }
      if (results[1].status === "fulfilled") {
        setSectors(
          (results[1].value || []).map((row) => ({
            value: String(row.id),
            label: sectorLabel(row),
            code: row.sectorCode,
          }))
        );
      }
      setChoicesError(
        results.some((result) => result.status === "rejected")
          ? employeeFacilityContent.noChoices
          : ""
      );
    });
    return () => {
      active = false;
    };
  }, [choicesRetry]);

  // Filter, page বা page size বদলালে আগের page-এর bulk selection মুছে দেয়।
  useEffect(() => {
    setSelected([]);
  }, [query.filters, query.page, query.limit]);

  // বর্তমান query অনুযায়ী page data আনে, পুরোনো request abort করে এবং page সীমা ঠিক রাখে।
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    const currentFilters = query.filters;
    new EmployeeFacilityService()
      .getAll(
        currentFilters.sector,
        currentFilters.employee,
        currentFilters.status,
        currentFilters.start,
        currentFilters.end,
        query.page,
        query.limit,
        false,
        { signal: controller.signal }
      )
      .then((result) => {
        if (controller.signal.aborted) return;
        const records = result.mergedData || [];
        const count = Number(result.total ?? records.length);
        const lastPage = Math.max(1, Math.ceil(count / query.limit));
        if (query.page > lastPage) {
          setQuery((current) => ({ ...current, page: lastPage }));
          return;
        }
        setRows(records);
        setTotal(count);
        setSelected((current) =>
          current.filter((id) => records.some((row) => row.id === id))
        );
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setError(employeeFacilityContent.loadError);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [query]);

  useEffect(() => {
    let active = true;

    new EmployeeFacilityService()
      .getZoneList()
      .then((data) => {
        if (active) {
          setZones(Array.isArray(data) ? data : []);
        }
      })
      .catch((err) => {
        console.error("Failed to load zones:", err);
      });

    return () => {
      active = false;
    };
  }, []);
  // Filter definition-গুলোকে GlobalFilters component-এর field format-এ রূপান্তর করে।
  const fields = useMemo(() => {
    const definitions = [
      ["sector", "select", employeeFacilityContent.fields.sector[1], sectors],
      [
        "employee",
        "select",
        employeeFacilityContent.fields.employee[1],
        employees,
      ],
      [
        "status",
        "select",
        employeeFacilityContent.fields.status[1],
        statusOptions,
      ],
      ["start", "date"],
      ["end", "date"],
    ];
    return definitions.map(([key, type, placeholder, options]) => ({
      key,
      label: employeeFacilityContent.fields[key][0],
      type,
      placeholder,
      options,
      value: filters[key],
      onChange: (input) =>
        setFilters((current) => ({ ...current, [key]: input })),
    }));
  }, [employees, filters, sectors]);

  // বর্তমান filter প্রয়োগ করে প্রথম ফলাফলের page খোলে।
  function search() {
    setQuery((current) => ({ ...current, filters: { ...filters }, page: 1 }));
  }

  // Filter input ও applied query—দুটোকেই default মানে ফিরিয়ে নেয়।
  function resetFilters() {
    const next = defaultFilters();
    setFilters(next);
    setQuery((current) => ({ ...current, filters: next, page: 1 }));
  }

  // Modal খোলার আগে নির্বাচিত id-গুলো bulk request-এর জন্য রেখে দেয়।
  function openBulkUpdate() {
    pending.current = [...selected];
    setBulkOpen(true);
  }

  const getZoneName = useCallback(
    (zoneId) => {
      if (zoneId == null || zoneId === "") return "—";

      const zone = zones.find((item) => String(item.id) === String(zoneId));

      return zone?.zoneName || `Zone ID: ${zoneId}`;
    },
    [zones]
  );
  const displayRows = useMemo(
    () =>
      rows.map((row) => ({
        ...row,
        zoneName: getZoneName(row.zoneId),
      })),
    [rows, getZoneName]
  );
  // অনুমতি থাকলে row selection, status control ও action menu-সহ table column বানায়।
  const columns = useMemo(
    () => [
      ...(canApprove
        ? [
            {
              name: (
                <input
                  type="checkbox"
                  className="facility-selection"
                  aria-label={employeeFacilityContent.selectAll}
                  checked={
                    rows.length > 0 &&
                    rows.every((row) => selected.includes(row.id))
                  }
                  ref={(node) => {
                    if (node)
                      node.indeterminate =
                        selected.length > 0 &&
                        !rows.every((row) => selected.includes(row.id));
                  }}
                  onChange={(event) =>
                    setSelected(
                      event.target.checked ? rows.map((row) => row.id) : []
                    )
                  }
                />
              ),
              width: "3%",
              cell: (row) => (
                <input
                  type="checkbox"
                  className="facility-selection"
                  aria-label={`Select ${employeeName(row)}`}
                  checked={selected.includes(row.id)}
                  onChange={(event) =>
                    setSelected((current) =>
                      event.target.checked
                        ? [...new Set([...current, row.id])]
                        : current.filter((item) => item !== row.id)
                    )
                  }
                />
              ),
            },
          ]
        : []),
      {
        name: "ID",
        width: "4%",
        sortable: true,
        selector: (row) => Number(row.id) || row.id,
        cell: (row) => <span>{value(row.id)}</span>,
      },
      {
        name: employeeFacilityContent.columns.employee,
        width: "16%",
        sortable: true,
        selector: employeeName,
        cell: (row) => (
          <div className="employee-cell">
            <strong>{employeeName(row)}</strong>
            {row.employee?.emp_id && <small>{row.employee.emp_id}</small>}
            <small>{value(row.employeeType)}</small>
          </div>
        ),
      },
      {
        name: employeeFacilityContent.columns.team,
        width: "15%",
        sortable: true,
        selector: (row) => row.designation?.name,
        cell: (row) => (
          <div className="employee-cell">
            <strong>{value(row.designation?.name)}</strong>
            <small>{value(row.department?.name)}</small>
            <small>{value(row.company?.nameEn)}</small>
          </div>
        ),
      },
      {
        name: employeeFacilityContent.columns.location,
        width: "17%",
        sortable: true,
        selector: (row) => row.jDate,
        cell: (row) => (
          <div className="employee-cell">
            <strong>{sectorLabelOf(row.sector)}</strong>
            <small>{value(row.shift?.shiftName)}</small>
            <small>Zone: {getZoneName(row.zoneId)}</small>
            <small>
              {employeeFacilityContent.columns.joined} {dateLabel(row.jDate)}
            </small>
            <small>Facility date {dateLabel(row.fDate)}</small>
          </div>
        ),
      },
      {
        total: { Gross: "sGross" },
        name: employeeFacilityContent.columns.salary,
        width: "14%",
        sortable: true,
        selector: (row) => Number(row.sGross),
        cell: (row) => (
          <div className="employee-cell">
            <strong>{money(row.sGross)}</strong>
            <small>{value(row.paymentMethod)}</small>
          </div>
        ),
      },
      {
        total: { "T-Leaves": "tLeave" },
        name: "T-Leaves",
        width: "9%",
        sortable: true,
        selector: (row) => Number(row.tLeave) || 0,
        cell: (row) => (
          <div className="employee-cell">
            <strong className="facility-leave-count">
              {value(row.tLeave)}
            </strong>
            <small>Eligible: {value(row.eligibleLeaves)}</small>
          </div>
        ),
      },
      {
        name: "Note",
        width: "14%",
        cell: (row) => <EmployeeFacilityNoteCell note={row.note} />,
      },
      {
        name: employeeFacilityContent.columns.status,
        width: "12%",
        cell: (row) => (
          <div className="employee-cell">
            <div
              className="global-table-status"
              data-status={row.status?.trim().toLowerCase()}
            >
              <Renderer
                permissions={[permissions.employeeFacility.approved]}
                status={row.status}
              >
                <UpdateEmployeeFacilityStatus
                  details={row}
                  label={row.status}
                  onSuccess={refresh}
                />
              </Renderer>
            </div>
            {[
              ["Created by", actorName(row.crBy ?? row.createdBy)],
              ["Approved by", actorName(row.appBy ?? row.approvedBy)],
              [
                "Authorized by",
                actorName(row.authBy ?? row.authorizedBy ?? row.authorized_by),
              ],
            ]
              .filter(([, name]) => name)
              .map(([label, name]) => (
                <small key={label}>
                  {label}: {name}
                </small>
              ))}
          </div>
        ),
      },
      {
        name: employeeFacilityContent.columns.actions,
        width: "5%",
        cell: (row) => <FacilityActionMenu row={row} onSuccess={refresh} />,
      },
    ],
    [canApprove, refresh, rows, selected, getZoneName]
  );

  // একাধিক নির্বাচিত facility-তে status পাঠায় এবং ব্যর্থ id-গুলো retry-র জন্য রেখে দেয়।
  async function updateBulk(_id, status) {
    const ids = [...pending.current];
    const results = await Promise.allSettled(
      ids.map((id) => new EmployeeFacilityService().updateStatus(id, status))
    );
    const failed = ids.filter(
      (_id, index) => results[index].status === "rejected"
    );
    pending.current = failed;
    setSelected(failed);
    if (failed.length) {
      refresh();
      throw new Error(
        employeeFacilityContent.bulkPartialError(
          ids.length - failed.length,
          failed.length
        )
      );
    }
  }

  return {
    filters,
    setFilters,
    query,
    setQuery,
    // rows,
     rows: displayRows,
    total,
    loading,
    error,
    print,
    setPrint,
    employees,
    sectors,
    choicesError,
    setChoicesRetry,
    selected,
    setSelected,
    bulkOpen,
    setBulkOpen,
    canApprove,
    refresh,
    fields,
    columns,
    updateBulk,
    search,
    resetFilters,
    openBulkUpdate,
  };
}
