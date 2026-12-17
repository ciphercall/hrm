// General imports
import React, { useState, useMemo, useEffect, Suspense } from 'react';
import GlobalFilter from '../table/react-tables/GlobalFilter.jsx';
import Card from '../../components/ui/Card.jsx';
import Icon from '../../components/ui/Icon.jsx';
import Tooltip from '../../components/ui/Tooltip.jsx';
import Modal from '../../components/ui/Modal.jsx';
import Select from '../../components/ui/Select.jsx';
import Textarea from '../../components/ui/Textarea.jsx';
import Textinput from '../../components/ui/Textinput.jsx';
import Fileinput from '../../components/ui/Fileinput.jsx';
import Checkbox from '../../components/ui/Checkbox.jsx';
import Button from '../../components/ui/Button.jsx';
import Loading from '../../components/Loading.jsx';
import Alert from '../../components/ui/Alert.jsx';
import ReactSelect from 'react-select';
import Flatpickr from 'react-flatpickr';
import dayjs from 'dayjs';
import customStyles from '../../components/ui/data-table-component/CustomStyles.js';
import ExportCSV from '../../components/ui/data-table-component/ExportCSV.jsx';
import { useSelector } from 'react-redux';
import { FiRotateCw } from 'react-icons/fi';

// New data table
import DataTable from 'react-data-table-component';

// For custom dark theme
import initTheme from '../../components/ui/data-table-component/CustomTheme.js';
import Select2 from 'react-select';
import { toast } from 'react-toastify';
import EffectModal from '../../components/ui/EffectModal.jsx';

// Services
import PayrollService from '../../services/PayrollService.js';
import EmployeeService from '../../services/EmployeeService.js';
import SectorService from '../../services/SectorService.js';

// specific components
// import UpdatePayrollModal from "@/components/encaps/payrolls/UpdatePayrollModal";
import DeletePayrollDialog from '../../components/encaps/oldPayrolls/OldDeletePayrollDialog.jsx';
import OldPayrollDetails from '../../components/encaps/oldPayrolls/OldPayrollDetails.jsx';
import UpdatePayrollStatus from '../../components/encaps/oldPayrolls/OldUpdatePayrollStatus.jsx';
import { Link } from 'react-router-dom';
import Renderer from '../../components/ui/authorization/Renderer.jsx';
import permissions from '../../constant/permissions.js';
import QSURL from '../../services/QSURL.js';

// Redux
import { handleSidebarCollapsed } from '../../store/layout.js';
import { useDispatch } from 'react-redux';
import { getErrorMessage } from "@/lib/errorEnvelope";

const OldPayrollIndex = () => {
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(50);
  const [totalRows, setTotalRows] = useState(0);
  // Columns for showing data
  const COLUMNS = [
    { name: 'ID', selector: (row) => row?.id, width: '4rem' },
    {
      name: 'Employee',
      selector: (row) => row?.employee?.name,
      wrap: true,
      width: '9rem',
    },
    {
      name: 'Sector',
      selector: (row) => row?.sector,
      wrap: true,
    },
    {
      name: 'Month',
      selector: (row) => row?.month,
      wrap: true,
    },
    {
      name: 'Basic',
      selector: (row) => row?.basics,
      wrap: true,
    },
    {
      name: 'House',
      selector: (row) => row?.houses,
      wrap: true,
    },
    {
      name: 'Medical',
      selector: (row) => row?.medicals,
      wrap: true,
    },
    {
      name: 'Food',
      selector: (row) => row?.foods,
      wrap: true,
    },
    {
      name: 'Gross Salary',
      selector: (row) => row?.sGross,
      wrap: true,
      width: '8rem',
    },
    {
      name: 'Abs Days',
      selector: (row) => row?.absentDays,
      wrap: true,
      width: '7rem',
    },
    {
      name: 'Abs Deduction',
      selector: (row) => row?.absenceDeduction,
      wrap: true,
      width: '9rem',
    },
    {
      name: 'PF',
      selector: (row) => row?.providentFund,
      wrap: true,
    },
    {
      name: 'Service Bill',
      selector: (row) => row?.serviceBill,
      wrap: true,
      width: '8rem',
    },
    {
      name: 'Loan',
      selector: (row) => row?.loan,
      wrap: true,
    },
    {
      name: 'Tax',
      selector: (row) => row?.tax,
      wrap: true,
    },
    {
      name: 'Punishment',
      selector: (row) => row?.punishment,
      wrap: true,
      width: '8rem',
    },
    {
      name: 'Mess',
      selector: (row) => row?.mess,
      wrap: true,
    },
    {
      name: 'Mess Deposit',
      selector: (row) => row?.messDeposit,
      wrap: true,
      width: '9rem',
    },
    {
      name: 'Others',
      selector: (row) => row?.others,
      wrap: true,
    },
    {
      name: 'Others Payable',
      selector: (row) => row?.othersPayable,
      wrap: true,
      width: '9rem',
    },
    {
      name: 'Net Salary',
      selector: (row) => row?.netSalary,
      wrap: true,
      width: '9rem',
    },
    {
      name: 'Net Pay',
      selector: (row) => row?.netPay,
      wrap: true,
    },
    {
      name: 'Net Receivable',
      selector: (row) => row?.netReceivable,
      wrap: true,
      width: '9rem',
    },
    {
      name: 'Adjustment',
      selector: (row) => row?.adjustment,
      wrap: true,
      width: '9rem',
    },
    {
      name: 'Cr By',
      selector: (row) => row?.crBy,
      wrap: true,
    },
    {
      name: 'App By',
      selector: (row) => row?.appBy,
      wrap: true,
    },
    {
      name: 'Status',
      selector: (row) => row?.status,
      cell: (row) => {
        const [details, setDetails] = useState(null);

        // Get details
        async function getOne(id) {
          try {
            const data = await new PayrollService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }

        return (
          <Renderer
            permissions={[permissions.payroll.approved]}
            status={row?.status?.status}
          >
            <UpdatePayrollStatus
              onOpen={() => getOne(row?.status?.id)}
              label={row?.status?.status}
              details={details}
              onSuccess={getAll}
            />
          </Renderer>
        );
      },
    },
    {
      name: 'Action',
      selector: (row) => row?.action, // Action is id
      cell: (row) => {
        const [details, setDetails] = useState(null);

        async function getOne(id) {
          try {
            const data = await new PayrollService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }

        // EffectModal is for showing details

        return (
          <div className='flex space-x-3 rtl:space-x-reverse'>
            <Renderer permissions={[permissions.payroll.read]}>
              <Link to={`/old-payroll-details/${row?.action}`}>
                <Tooltip
                  content='Details'
                  placement='top'
                  arrow
                  animation='shift-away'
                  theme='success'
                >
                  <button type='button' className={`action-btn bg-success-600`}>
                    <Icon icon='heroicons:eye' />
                  </button>
                </Tooltip>
              </Link>
            </Renderer>
            <Renderer permissions={[permissions.payroll.update]}>
              <Link to={`/old-update-payroll/${row?.action}`}>
                <Tooltip
                  content='Update'
                  placement='top'
                  arrow
                  animation='shift-away'
                  theme='warning'
                >
                  <button type='button' className={`action-btn bg-warning-600`}>
                    <Icon icon='heroicons:pencil-square' />
                  </button>
                </Tooltip>
              </Link>
            </Renderer>
            <Renderer permissions={[permissions.payroll.delete]}>
              <DeletePayrollDialog
                id={row?.action}
                onSuccess={getAll}
                name={''}
              />
            </Renderer>
          </div>
        );
      },
    },
  ]?.map((item) => ({ ...item, center: true, wrap: true }));
  const columns = useMemo(() => COLUMNS, []);

  const { darkMode } = useSelector((state) => state.layout);

  //  Call init theme like this
  initTheme();

  // payroll list
  const [payrolls, setPayrolls] = useState([]);

  const [getLoading, setGetLoading] = useState(false);
  const [totalItems, setTotalItems] = useState(0);

  const dispatch = useDispatch();

  // Supplementary form states
  const [employees, setEmployees] = useState([]);
  const [employee, setEmployee] = useState(null);
  const [sectors, setSectors] = useState([]);
  const [sector, setSector] = useState(null);

  async function getAll(
    filterEmployee,
    filterSector,
    filterServiceBill,
    filterStatus,
    page = currentPage,
    limit = rowsPerPage
  ) {
    setGetLoading(true);
    try {
      const data = await new PayrollService().getAll(
        filterEmployee,
        filterSector,
        filterServiceBill,
        filterStatus,
        page,
        limit
      );
      // setPayrolls(data);
      setPayrolls(data.mergedData);
      setTotalItems(data.total);
      setTotalRows(data.total); // Set total rows for pagination
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
  }

  // Handle page change
  const handlePageChange = (page) => {
    setCurrentPage(page);
    getAll(
      filterEmployee?.value,
      filterSector?.value,
      filterServiceBill,
      filterStatus,
      page,
      rowsPerPage
    );
  };

  // Handle rows per page change
  const handleRowsPerPageChange = (newRowsPerPage, page) => {
    setRowsPerPage(newRowsPerPage);
    setCurrentPage(1); // Reset to first page when changing rows per page
    getAll(
      filterEmployee?.value,
      filterSector?.value,
      filterServiceBill,
      filterStatus,
      1, // Always go to first page when changing rows per page
      newRowsPerPage
    );
  };

  // Helper data
  async function getSupplements() {
    try {
      const empData = await new EmployeeService().getEmpList();
      const secData = await new SectorService().options();

      const emps = empData?.map((emp) => ({
        label: `${emp?.first_name} ${emp?.last_name} (${emp?.emp_id})`,
        value: emp?.id,
      }));

      const optSectors = sectors?.map((item) => ({
        label: item?.name,
        value: item?.id,
      }));

      setEmployees(emps);
      setSectors(secData);
    } catch (err) {
      console.log(err);
    }
  }

  // Runs once, to get data
  useEffect(() => {
    getAll();
    getSupplements();
    dispatch(handleSidebarCollapsed(true));

    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, []);

  const data = useMemo(
    () =>
      payrolls?.map((prl) => ({
        ...prl,
        employee: {
          name: `${prl?.employee?.first_name} ${prl?.employee?.last_name} (${
            prl?.employee?.emp_id
          }) ${dayjs(prl?.employee?.doj).format('MMM D, YYYY')} `,
        },
        sector: prl?.sector?.name,
        action: prl?.id,
        status: {
          id: prl?.id,
          status: prl?.status,
        },
      })),
    [payrolls]
  );

  // Form state
  const [employeeId, setEmployeeId] = useState('');
  const [sectorId, setSectorId] = useState('');
  const [basics, setBasic] = useState('');
  const [houses, setHouse] = useState('');
  const [medicals, setMedical] = useState('');
  const [foods, setFood] = useState('');
  const [mess, setMess] = useState('');
  const [month, setMonth] = useState('');
  const [absentDays, setAbsDays] = useState('');
  const [sGross, setSGross] = useState('');
  const [absenceDeduction, setAbsenceDeduction] = useState('');
  const [punishment, setPunishment] = useState('');
  const [loan, setLoan] = useState('');
  const [messDeposit, setMessDeposit] = useState('');
  const [others, setOthers] = useState('');
  const [othersPayable, setOthersPayable] = useState('');
  const [netSalary, setNetSalary] = useState('');
  const [netPay, setNetPay] = useState('');
  const [netReceivable, setNetReceivable] = useState('');
  const [adjustment, setAdjustment] = useState('');
  const [providentFund, setProvidentFund] = useState('');
  const [serviceBill, setServiceBill] = useState('');
  const [tax, setTax] = useState('');
  const [crBy, setCrBy] = useState('');
  const [appBy, setAppBy] = useState('');
  const [status, setStatus] = useState('');

  // Filtering state
  const [filterEmployee, setFilterEmployee] = useState(null);
  const [filterSector, setFilterSector] = useState(null);
  const [filterServiceBill, setFilterServiceBill] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);

  // UX state, for alerts and others
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  const handleResetFilters = () => {
    // Clear all filter states
    setFilterEmployee(null);
    setFilterSector(null);
    setFilterServiceBill('');
    setFilterStatus('');

    // Reset pagination and fetch all data
    setPagination({
      first: 0,
      rows: 50,
      page: 0,
      totalRecords: 0,
    });
  };

  async function handleCreate(e) {
    e.preventDefault();

    setLoading(true);
    try {
      setSuccess('');
      setError('');
      setValMsgs({});

      const payload = new FormData();
      payload.append('employeeId', employee?.value);
      payload.append('sectorId', sector?.value);
      payload.append('sGross', sGross);
      payload.append('month', month);
      payload.append('basics', basics);
      payload.append('houses', houses);
      payload.append('medicals', medicals);
      payload.append('foods', foods);
      payload.append('mess', mess);
      payload.append('absentDays', absentDays);
      payload.append('absenceDeduction', absenceDeduction);
      payload.append('providentFund', providentFund);
      payload.append('punishment', punishment);
      payload.append('messDeposit', messDeposit);
      payload.append('serviceBill', serviceBill);
      payload.append('tax', tax);
      payload.append('loan', loan);
      payload.append('others', others);
      payload.append('othersPayable', othersPayable);
      payload.append('netPay', netPay);
      payload.append('netSalary', netSalary);
      payload.append('netReceivable', netReceivable);
      payload.append('adjustment', adjustment);
      payload.append('crBy', crBy);
      payload.append('appBy', appBy);
      payload.append('status', status);

      const data = await new PayrollService().create(payload);

      const msg = 'Payroll added!';
      setSuccess(msg);
      await getAll();
      setShowCreateModal(false);
      toast.success(msg);

      setEmployeeId('');
      setSectorId('');
      setMonth('');
      setBasic('');
      setHouse('');
      setMedical('');
      setFood('');
      setMess('');
      setSGross('');
      setAbsDays('');
      setAbsenceDeduction('');
      setProvidentFund('');
      setLoan('');
      setPunishment('');
      setServiceBill('');
      setTax('');
      setMessDeposit('');
      setOthers('');
      setOthersPayable('');
      setNetSalary('');
      setNetPay('');
      setNetReceivable('');
      setAdjustment('');
      setCrBy('');
      setAppBy('');
      setStatus('');
    } catch (err) {
      console.log(err);
      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
      setValMsgs(err?.response?.data?.errors);
    }
    setLoading(false);
  }
  return (
    <div>
      <h4>Search Payroll</h4>
      {/* TODO put filter here with employee, sector, serviceBill, status */}
      <div className='grid grid-cols-1 md:grid-cols-4 gap-2 rounded-xl p-4  shadow-neutral-400 my-4 border-[1px] border-primary-500'>
        <div>
          <label className='form-label'>Employee</label>
          <ReactSelect
            className='react-select'
            classNamePrefix='select'
            options={employees}
            value={filterEmployee}
            onChange={setFilterEmployee}
          />
        </div>
        <div>
          <label className='form-label'>Sector</label>
          <ReactSelect
            className='react-select'
            classNamePrefix='select'
            options={sectors}
            value={filterSector}
            onChange={setFilterSector}
          />
        </div>
        <Textinput
          label='Service Bill'
          type='text'
          placeholder={'Service Bill'}
          value={filterServiceBill}
          onChange={(e) => setFilterServiceBill(e.target.value)}
        />
        <Select
          label={'Status'}
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          options={[
            { label: 'Approved', value: 'Approved' },
            { label: 'Declined', value: 'Declined' },
            { label: 'Pending', value: 'Pending' },
          ]}
          className='my-2'
        />

        <div className='flex items-end'>
          <Button
            className='btn btn-primary btn-sm'
            isLoading={getLoading}
            disabled={getLoading}
            onClick={() =>
              getAll(
                filterEmployee?.value,
                filterSector?.value,
                filterServiceBill,
                filterStatus
              )
            }
          >
            Search
          </Button>
        </div>
      </div>
      <div className='flex justify-end my-2 gap-4'>
        <Renderer permissions={[permissions.payroll.print]}>
          <Link
            to={new QSURL('/_print/old-payroll-print')
              .append('filterEmployee', filterEmployee?.value)
              .append('filterSector', filterSector?.value)
              .append('filterServiceBill', filterServiceBill)
              .append('filterStatus', filterStatus)
              .get()}
          >
            <Button
              text={'Print'}
              icon={'heroicons:printer'}
              className='bg-success-600 btn-sm'
              textColor='text-black'
            />
          </Link>
        </Renderer>
        <Renderer permissions={[permissions.payroll.create]}>
          <Link to='/old-generate-payroll'>
            <Button
              text={'add'}
              icon={'heroicons:plus'}
              className='bg-primary-500 btn-sm'
            />
          </Link>
        </Renderer>
      </div>
      {getLoading ? (
        <Loading />
      ) : (
        <Card>
          <ExportCSV data={payrolls} />

          <DataTable
            theme={darkMode ? 'solarized' : 'default'}
            title='Manage Payroll'
            columns={columns}
            fixedHeader
            fixedHeaderScrollHeight='800px'
            data={data}
            customStyles={{
              ...customStyles,
              headCells: {
                style: {
                  whiteSpace: 'normal',
                },
              },
            }}
            pagination
            paginationServer // Enable server-side pagination
            paginationTotalRows={totalRows} // Total rows from backend
            paginationDefaultPage={currentPage} // Current page
            paginationPerPage={rowsPerPage} // Rows per page
            paginationRowsPerPageOptions={[50, 100, 150, 200]}
            onChangePage={handlePageChange} // Handle page change
            onChangeRowsPerPage={handleRowsPerPageChange} // Handle rows per page change
          />
        </Card>
      )}
    </div>
  );
};
export default OldPayrollIndex;
