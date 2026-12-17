import useLatestCallback from "@/hooks/useLatestCallback";
import React, { useEffect, useMemo, useRef, useState } from "react";
import dayjs from "dayjs";
import { useReducedMotion } from "framer-motion";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import Icon from "@/components/ui/Icon";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import CircularService from "@/services/CircularService";
import DepartmentService from "@/services/DepartmentService";
import CircularColumns from "./components/CircularColumns";
import CircularFilters from "./components/CircularFilters";
import CircularResults from "./components/CircularResults";
import { formatFilterDate } from "./components/circularReportFields";
import "./CircularIndex.css";

// Circular list API call-এ request id দিয়ে পুরনো response-কে নতুন rows overwrite করতে দেয় না।
export default function CircularIndex() {
  const reduced = useReducedMotion(),
    latestRequest = useRef(0);
  const [currentPage, setCurrentPage] = useState(1),
    [rowsPerPage, setRowsPerPage] = useState(50),
    [totalRows, setTotalRows] = useState(0);
  const [showPrintViewer, setShowPrintViewer] = useState(false),
    [circulars, setCirculars] = useState([]),
    [loading, setGetLoading] = useState(true),
    [departments, setDepartments] = useState([]);
  const [cId, setCId] = useState(""),
    [filterCName, setFilterCName] = useState(""),
    [filterStatus, setFilterStatus] = useState(""),
    [department, setDepartment] = useState(null),
    [start, setStart] = useState(null),
    [end, setEnd] = useState(dayjs());
  // Current search values ও page size দিয়ে circular records fetch করে।
  async function getAll(
    id,
    dept,
    name,
    status,
    from,
    to,
    page = currentPage,
    limit = rowsPerPage
  ) {
    const request = ++latestRequest.current;
    setGetLoading(true);
    try {
      const data = await new CircularService().getAll(
        id,
        dept,
        name,
        status,
        formatFilterDate(from),
        formatFilterDate(to),
        page,
        limit
      );
      if (request !== latestRequest.current) return;
      setCirculars(data.mergedData || []);
      setTotalRows(data.total);
    } catch (error) {
      console.log(error);
      if (request === latestRequest.current)
        toast.error("Unable to refresh circulars. Please try again.");
    } finally {
      if (request === latestRequest.current) setGetLoading(false);
    }
  }
  const refreshTable = useLatestCallback(() =>
    getAll(cId, department?.value, filterCName, filterStatus, start, end)
  );
  // Department filter options entry-তে fetch করে।
  async function getSupplements() {
    try {
      const data = await new DepartmentService().getAll();
      setDepartments(
        data.map((item) => ({ label: item.name, value: item.id }))
      );
    } catch (error) {
      console.log(error);
    }
  }
  useEffect(() => {
    getAll();
    getSupplements();
  }, []);
  // API's nested relation data-কে table columns যে flat shape আশা করে তাতে রূপান্তর করে।
  const data = useMemo(
    () =>
      circulars?.map((row) => ({
        ...row,
        department: row?.department?.name,
        designation: row?.designation?.name,
        employee: {
          name: `${row?.employee?.first_name} ${row?.employee?.last_name} (${row?.employee?.emp_id})`,
        },
        action: row?.id,
        status: { id: row?.id, status: row?.status },
      })),
    [circulars]
  );
  const columns = useMemo(() => CircularColumns(refreshTable), [refreshTable]);
  // Filter apply/reset callback-এ page ও API query একসাথে update করে।
  const search = () => {
    setCurrentPage(1);
    getAll(
      cId,
      department?.value,
      filterCName,
      filterStatus,
      start,
      end,
      1,
      rowsPerPage
    );
  };
  const reset = () => {
    setCId("");
    setDepartment(null);
    setFilterCName("");
    setFilterStatus("");
    setStart(null);
    setEnd(dayjs());
    setCurrentPage(1);
    getAll("", "", "", "", null, dayjs(), 1, rowsPerPage);
  };
  const handlePageChange = (page) => {
    setCurrentPage(page);
    getAll(
      cId,
      department?.value,
      filterCName,
      filterStatus,
      start,
      end,
      page,
      rowsPerPage
    );
  };
  const handleRowsPerPageChange = (limit) => {
    setRowsPerPage(limit);
    setCurrentPage(1);
    getAll(
      cId,
      department?.value,
      filterCName,
      filterStatus,
      start,
      end,
      1,
      limit
    );
  };
  const filterModel = {
    loading,
    refreshTable,
    cId,
    setCId,
    filterCName,
    setFilterCName,
    department,
    setDepartment,
    departments,
    filterStatus,
    setFilterStatus,
    start,
    setStart,
    end,
    setEnd,
    search,
    reset,
    showPrintViewer,
    setShowPrintViewer,
  };
  const resultModel = {
    showPrintViewer,
    columns,
    data,
    totalRows,
    loading,
    currentPage,
    rowsPerPage,
    handlePageChange,
    handleRowsPerPageChange,
  };

  return (
    <div className="circular-workspace">
      <header className="circular-page-heading">
        <div>
          <h1>JOB CIRCULARS</h1>
          <p>Manage recruitment campaigns and application deadlines.</p>
        </div>
        <Renderer permissions={[permissions.circular.create]}>
          <Link
            to="/circular-create"
            className="global-filters-link global-filters-add"
          >
            <Icon icon="heroicons:plus" />
            <span>Add Circular</span>
          </Link>
        </Renderer>
      </header>
      <CircularFilters model={filterModel} />
      <CircularResults model={resultModel} reduced={reduced} />
    </div>
  );
}
