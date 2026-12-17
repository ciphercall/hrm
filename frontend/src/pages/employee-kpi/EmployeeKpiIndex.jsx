// General imports
import React, { useState, useMemo, useEffect, Suspense } from "react";
import Tooltip from "@/components/ui/Tooltip";
import Modal from "@/components/ui/Modal";
import Select from "@/components/ui/Select";
import Textarea from "@/components/ui/Textarea";
import Textinput from "@/components/ui/Textinput";
import Fileinput from "@/components/ui/Fileinput";
import Checkbox from "@/components/ui/Checkbox";
import Button from "@/components/ui/Button";
import Alert from "@/components/ui/Alert";
import ReactSelect from "react-select";
import {
  useTable,
  useRowSelect,
  useSortBy,
  useGlobalFilter,
  usePagination,
} from "react-table";
import Select2 from "react-select";
import { toast } from "react-toastify";
import EffectModal from "@/components/ui/EffectModal";

// Services
import EmployeeKpiService from "@/services/EmployeeKpiService";
import EmployeeKpiFilters from "./components/EmployeeKpiFilters";
import EmployeeKpiTable from "./components/EmployeeKpiTable";
import EmployeeService from "@/services/EmployeeService";
import SectorService from "@/services/SectorService";
import { sectorLabel } from "@/services/SectorService";
import { sectorLabelOf } from "../../utils/sectorDisplay.js";

// specific components
//import UpdateEmployeeKpiModal from "@/components/encaps/employeekpis/UpdateEmployeeKpiModal";
import DeleteEmployeeKpiDialog from "@/components/encaps/employeekpis/DeleteEmployeeKpiDialog";
import EmployeeKpiDetails from "@/components/encaps/employeekpis/EmployeeKpiDetails";
import UpdateEmployeeKpiStatus from "@/components/encaps/employeekpis/UpdateEmployeeKpiStatus";
import { Link } from "react-router-dom";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import dayjs from "dayjs";
import QSURL from "@/services/QSURL";
import { getErrorMessage } from "@/lib/errorEnvelope";

const IndeterminateCheckbox = React.forwardRef(
  ({ indeterminate, ...rest }, ref) => {
    const defaultRef = React.useRef();
    const resolvedRef = ref || defaultRef;

    React.useEffect(() => {
      resolvedRef.current.indeterminate = indeterminate;
    }, [resolvedRef, indeterminate]);

    return (
      <>
        <input
          type="checkbox"
          ref={resolvedRef}
          {...rest}
          className="table-checkbox"
        />
      </>
    );
  }
);

const EmployeeKpiIndex = () => {
  // Columns for showing data
  const COLUMNS = [
    {
      Header: "ID",
      accessor: "id",
      Cell: (row) => <span>{row?.cell?.value}</span>,
    },
    {
      Header: "Employee",
      accessor: "employee",
      Cell: (row) => <span>{row?.cell?.value?.name}</span>,
    },
    {
      Header: "Sector",
      accessor: "sector",
      Cell: (row) => <span>{row?.cell?.value}</span>,
    },
    {
      Header: "KPI Person",
      accessor: "kpiPerson",
      Cell: (row) => <span>{row?.cell?.value}</span>,
    },
    {
      Header: "Select Month",
      accessor: "selectMonth",
      Cell: (row) => <span>{row?.cell?.value}</span>,
    },
    {
      Header: "Work Experience Officer",
      accessor: "workExperienceOfficer",
      Cell: (row) => <span>{row?.cell?.value}</span>,
    },
    {
      Header: "Work Experience Worker",
      accessor: "workExperienceWorker",
      Cell: (row) => <span>{row?.cell?.value}</span>,
    },
    {
      Header: "Total Employee Experience",
      accessor: "totalEmpXp",
      Cell: (row) => <span>{row?.cell?.value}</span>,
    },
    {
      Header: "Total Worker Experience",
      accessor: "totalWorkerXp",
      Cell: (row) => <span>{row?.cell?.value}</span>,
    },
    {
      Header: "Note",
      accessor: "note",
      Cell: (row) => <span>{row?.cell?.value}</span>,
    },
    {
      Header: "Created By",
      accessor: "crBy",
      Cell: (row) => <span>{row?.cell?.value}</span>,
    },
    {
      Header: "Approved By",
      accessor: "appBy",
      Cell: (row) => <span>{row?.cell?.value}</span>,
    },
    {
      Header: "Status",
      accessor: "status",
      Cell: (row) => {
        // One Kpi details
        const [details, setDetails] = useState(null);

        // Get details
        async function getOne(id) {
          try {
            const data = await new EmployeeKpiService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }

        return (
          <UpdateEmployeeKpiStatus
            onOpen={() => getOne(row?.cell?.value?.id)}
            label={row?.cell?.value?.status}
            details={details}
            onSuccess={getAll}
          />
        );
      },
    },
    {
      Header: "action",
      accessor: "action", // Action is id
      Cell: (row) => {
        const [details, setDetails] = useState(null);

        async function getOne(id) {
          try {
            const data = await new EmployeeKpiService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }

        // EffectModal is for showing details

        return (
          <div className="flex space-x-3 rtl:space-x-reverse">
            <Renderer permissions={[permissions.empKpi.read]}>
              <Link to={`/empkpi-details/${row?.cell?.value}`}>
                <Tooltip
                  content="Details"
                  placement="top"
                  arrow
                  animation="shift-away"
                  theme="success"
                >
                  <button type="button" className={`action-btn bg-success-600`}>
                    <Icon icon="heroicons:eye" />
                  </button>
                </Tooltip>
              </Link>
            </Renderer>
            <Renderer permissions={[permissions.empKpi.update]}>
              <Link to={`/update-employee-kpi/${row?.cell?.value}`}>
                <Tooltip
                  content="Update"
                  placement="top"
                  arrow
                  animation="shift-away"
                  theme="warning"
                >
                  <button type="button" className={`action-btn bg-warning-600`}>
                    <Icon icon="heroicons:pencil-square" />
                  </button>
                </Tooltip>
              </Link>
            </Renderer>
            <Renderer permissions={[permissions.empKpi.delete]}>
              <DeleteEmployeeKpiDialog
                id={row?.cell?.value}
                onSuccess={getAll}
                name={""}
              />
            </Renderer>
          </div>
        );
      },
    },
  ];
  const columns = useMemo(() => COLUMNS, []);

  // Kpi list
  const [employeekpis, setEmployeeKpis] = useState([]);

  const [getLoading, setGetLoading] = useState(false);

  // Supplementary form states
  const [employees, setEmployees] = useState([]);
  const [employee, setEmployee] = useState(null);
  const [sectors, setSectors] = useState([]);
  const [sector, setSector] = useState(null);

  async function getAll(
    filterEmployee,
    filterSector,
    filterKpiPerson,
    filterStatus,
    start,
    end
  ) {
    setGetLoading(true);
    try {
      start = start ? dayjs(start).format("YYYY-MM-DD") : "";
      end = dayjs(end).format("YYYY-MM-DD");

      const data = await new EmployeeKpiService().getAll(
        filterEmployee,
        filterSector,
        filterKpiPerson,
        filterStatus,
        start,
        end
      );
      setEmployeeKpis(data);
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
  }
  // Helper data
  async function getSupplements() {
    try {
      const empData = await new EmployeeService().getAll();
      const secData = await new SectorService().getAll();

      const optEmployees = employees?.map((item) => ({
        label: item?.first_name,
        value: item?.id,
      }));

      const optSectors = sectors?.map((item) => ({
        label: sectorLabel(item),
        value: item?.id,
        code: item?.sectorCode,
      }));

      const emps = empData?.map((emp) => ({
        label: emp?.first_name,
        value: emp?.id,
      }));

      const secList = secData?.map((sec) => ({
        label: sectorLabel(sec),
        value: sec?.id,
        code: sec?.sectorCode,
      }));

      setEmployees(optEmployees);
      setEmployees(emps);
      setSectors(optSectors);
      setSectors(secList);
    } catch (err) {
      console.log(err);
    }
  }
  // Runs once, to get data
  useEffect(() => {
    getAll();
    getSupplements();
  }, []);

  const data = useMemo(
    () =>
      employeekpis?.map((kpi) => ({
        ...kpi,
        employee: {
          name: `${kpi?.employee?.first_name} ${kpi?.employee?.last_name}`,
        },
        sector: sectorLabelOf(kpi?.sector),
        action: kpi?.id,
        status: {
          id: kpi?.id,
          status: kpi?.status,
        },
      })),
    [employeekpis]
  );
  // Table instance for data table
  const tableInstance = useTable(
    {
      columns,
      data,
      initialState: { pageSize: 5 },
    },
    useGlobalFilter,
    useSortBy,
    usePagination,
    useRowSelect,

    (hooks) => {
      hooks.visibleColumns.push((columns) => [
        {
          id: "selection",
          Header: ({ getToggleAllRowsSelectedProps }) => (
            <div>
              <IndeterminateCheckbox {...getToggleAllRowsSelectedProps()} />
            </div>
          ),
          Cell: ({ row }) => (
            <div>
              <IndeterminateCheckbox {...row.getToggleRowSelectedProps()} />
            </div>
          ),
        },
        ...columns,
      ]);
    }
  );
  const {
    getTableProps,
    getTableBodyProps,
    headerGroups,
    footerGroups,
    page,
    nextPage,
    previousPage,
    canNextPage,
    canPreviousPage,
    pageOptions,
    state,
    gotoPage,
    pageCount,
    setPageSize,
    setGlobalFilter,
    prepareRow,
  } = tableInstance;

  const { globalFilter, pageIndex, pageSize } = state;

  // Form state
  const [employeeId, setEmployeeId] = useState("");
  const [sectorId, setSectorId] = useState("");
  const [kpiPerson, setKpiPerson] = useState("");
  const [selectMonth, setSelectMonth] = useState("");
  const [workExperienceOfficer, setWorkExperienceOfficer] = useState(""); //json
  const [workExperienceWorker, setWorkExperienceWorker] = useState(""); //json
  const [totalEmpXp, setTotalEmpXp] = useState("");
  const [totalWorkerXp, setTotalWorkerXp] = useState("");
  const [note, setNote] = useState("");
  const [crBy, setCrBy] = useState("");
  const [appBy, setAppBy] = useState("");
  const [status, setStatus] = useState("");

  // Filtering state
  const [filterEmployee, setFilterEmployee] = useState(null);
  const [filterSector, setFilterSector] = useState(null);
  const [filterKpiPerson, setFilterKpiPerson] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(dayjs());

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);

  // UX state, for alerts and others
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  async function handleCreate(e) {
    e.preventDefault();

    setLoading(true);
    try {
      setSuccess("");
      setError("");
      setValMsgs({});

      const payload = new FormData();
      payload.append("employeeId", employee?.value);
      payload.append("sectorId", sector?.value);
      payload.append("kpiPerson", kpiPerson);
      payload.append("selectMonth", selectMonth);
      payload.append("workExperienceOfficer", workExperienceOfficer);
      payload.append("workExperienceWorker", workExperienceWorker);
      payload.append("totalEmpXp", totalEmpXp);
      payload.append("totalWorkerXp", totalWorkerXp);
      payload.append("note", note);
      payload.append("crBy", crBy);
      payload.append("appBy", appBy);
      payload.append("status", status);

      const data = await new EmployeeKpiService().create(payload);

      const msg = "EmployeeKPI added!";
      setSuccess(msg);
      await getAll();
      setShowCreateModal(false);
      toast.success(msg);

      setEmployeeId("");
      setSectorId("");
      setKpiPerson("");
      setSelectMonth("");
      setWorkExperienceOfficer("");
      setWorkExperienceWorker("");
      setTotalEmpXp("");
      setTotalWorkerXp("");
      setNote("");
      setCrBy("");
      setAppBy("");
      setStatus("");
    } catch (err) {
      console.log(err);
      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
      setValMsgs(err?.response?.data?.errors);
    }
    setLoading(false);
  }
  return (
    <div>
      <h4>Employee KPI</h4>
      {/* TODO put filter here with  employee, sector, kpiPerson, status */}
      <EmployeeKpiFilters
        employees={employees}
        sectors={sectors}
        filterEmployee={filterEmployee}
        setFilterEmployee={setFilterEmployee}
        filterSector={filterSector}
        setFilterSector={setFilterSector}
        filterKpiPerson={filterKpiPerson}
        setFilterKpiPerson={setFilterKpiPerson}
        filterStatus={filterStatus}
        setFilterStatus={setFilterStatus}
        start={start}
        setStart={setStart}
        end={end}
        setEnd={setEnd}
        getLoading={getLoading}
        onApply={() =>
          getAll(
            filterEmployee?.value,
            filterSector?.value,
            filterKpiPerson,
            filterStatus,
            start,
            end
          )
        }
      />
      <div className="flex justify-end my-2 gap-4">
        <Renderer permissions={[permissions.empkpi.print]}>
          <Link
            to={new QSURL("/_print/empkpi")
              .append("filterEmployee", filterEmployee?.value)
              .append("filterSector", filterSector?.value)
              .append("filterKpiPerson", filterKpiPerson)
              .append("filterStatus", filterStatus)
              .append("start", start ? dayjs(start).format("YYYY-MM-DD") : "")
              .append("end", end ? dayjs(end).format("YYYY-MM-DD") : "")
              .get()}
          >
            <Button
              text={"Print"}
              icon={"heroicons:printer"}
              className="bg-success-600 btn-sm"
              textColor="text-black"
            />
          </Link>
        </Renderer>
        <Renderer permissions={[permissions.empKpi.create]}>
          <Link to="/employee-kpi-create">
            <Button
              text={"add"}
              icon={"heroicons:plus"}
              className="bg-primary-500 btn-sm"
            />
          </Link>
        </Renderer>
      </div>
      <EmployeeKpiTable
        getLoading={getLoading}
        globalFilter={globalFilter}
        setGlobalFilter={setGlobalFilter}
        getTableProps={getTableProps}
        headerGroups={headerGroups}
        getTableBodyProps={getTableBodyProps}
        page={page}
        prepareRow={prepareRow}
        pageSize={pageSize}
        setPageSize={setPageSize}
        pageIndex={pageIndex}
        pageOptions={pageOptions}
        canPreviousPage={canPreviousPage}
        gotoPage={gotoPage}
        previousPage={previousPage}
        canNextPage={canNextPage}
        nextPage={nextPage}
        pageCount={pageCount}
      />
    </div>
  );
};
export default EmployeeKpiIndex;
