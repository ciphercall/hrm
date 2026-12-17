import { useState, useEffect } from 'react';
import dayjs from 'dayjs';
import Flatpickr from 'react-flatpickr';
import ReactSelect from 'react-select';
import Button from '../../components/ui/Button.jsx';
import { toast } from 'react-toastify';
import Th from '../../components/ui/table/Th.jsx';
import Td from '../../components/ui/table/Td.jsx';
import PayrollService from '../../services/PayrollService.js';
import SectorService from '../../services/SectorService.js';
import { Link } from 'react-router-dom';
import Select from '../../components/ui/Select.jsx';
import Select2 from 'react-select';

// Redux
import { handleSidebarCollapsed } from '../../store/layout.js';
import { useDispatch } from 'react-redux';

const columns = [
  'SN',
  'Sector',
  'Month',
  'Bank Name',
  'Bank Branch',
  'Account Holder',
  'Account No',
  'Routing No',
  'Basics',
  'Salary Gross',
  'Net Receivable',
  'Pay Method',
];

const OldBankPayrollSummaries = () => {
  const [trackList, setTrackList] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [sector, setSector] = useState(null);
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [selectedSectors, setSelectedSectors] = useState([]);

  const [loading, setLoading] = useState(false);
  const dispatch = useDispatch();

  useEffect(() => {
    init();
    dispatch(handleSidebarCollapsed(true));
    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, [dispatch]);

  async function init() {
    try {
      const secData = await new SectorService().options();

      const optSectors = sectors?.map((item) => ({
        label: item?.name,
        value: item?.id,
      }));

      setSectors(secData);
    } catch (err) {
      console.log(err);
    }
  }

  async function getData(sectorIds, month, year, paymentMethod) {
    setLoading(true);
    try {
      const monthString = month && year ? `${year}-${month}` : '';
      const data = await new PayrollService().getBankListPayrolls(
        sectorIds,
        monthString,
        paymentMethod
      );
      setTrackList(data);
    } catch (err) {
      toast.error('Error getting data!');
      console.log(err.response?.data || err);
    }
    setLoading(false);
  }

  return (
    <div>
      <h3>Bank Payroll Summaries</h3>
      <div className='grid grid-cols-1 md:grid-cols-4 gap-2 rounded-xl p-4 shadow-neutral-400 my-4 border-[1px] border-primary-500'>
        <div className=''>
          <label className='form-label'>Sectors</label>
          <Select2
            className='react-select'
            classNamePrefix='select'
            options={sectors}
            value={selectedSectors}
            onChange={setSelectedSectors}
            isMulti
          />
        </div>
        <Select
          label='Select month'
          placeholder='Select month'
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          options={[
            { label: 'January', value: 1 },
            { label: 'February', value: 2 },
            { label: 'March', value: 3 },
            { label: 'April', value: 4 },
            { label: 'May', value: 5 },
            { label: 'June', value: 6 },
            { label: 'July', value: 7 },
            { label: 'August', value: 8 },
            { label: 'September', value: 9 },
            { label: 'October', value: 10 },
            { label: 'November', value: 11 },
            { label: 'December', value: 12 },
          ]}
        />
        <Select
          label='Select year'
          placeholder='Select year'
          value={year}
          onChange={(e) => setYear(e.target.value)}
          options={[
            { label: '2024', value: 2024 },
            { label: '2025', value: 2025 },
            { label: '2026', value: 2026 },
            { label: '2027', value: 2027 },
          ]}
        />
        <Select
          label='Payment Method'
          placeholder='Select Payment Method'
          options={[
            { label: 'Bank', value: 'Bank' },
            { label: 'Cash', value: 'Cash' },
          ]}
          value={paymentMethod}
          onChange={(e) => setPaymentMethod(e.target.value)}
        />
        <div className='flex items-end'>
          <Button
            className='btn btn-primary btn-sm'
            isLoading={loading}
            onClick={() =>
              getData(
                selectedSectors.map((s) => s.value),
                month,
                year,
                paymentMethod
              )
            }
          >
            Load Data
          </Button>
        </div>
      </div>
      <div className='flex justify-end my-2'>
        <Link
          // to={`/_print/old-pay-bank-sum-print?sectorId=${
          //   sector?.value || ''
          // }&month=${year}-${month}&paymentMethod=${paymentMethod}`}
          to={`/_print/old-pay-bank-sum-print?sectorId=${selectedSectors
            .map((s) => s.value)
            .join(',')}&month=${year}-${month}&paymentMethod=${paymentMethod}`}
        >
          <Button
            text={'Print Bank Payroll Summaries'}
            icon={'heroicons:printer'}
            className='bg-success-600 btn-sm'
            textColor='text-black'
          />
        </Link>
      </div>
      {trackList.length > 0 && (
        <table className='w-full'>
          <thead>
            <tr>
              {columns.map((col, i) => (
                <Th key={i}>{col}</Th>
              ))}
            </tr>
          </thead>
          <tbody>
            {trackList.map((item, index) => (
              <tr key={index}>
                <Td>{index + 1}</Td>
                <Td>{item.sectorName || 'N/A'}</Td>
                <Td>{item.month}</Td>
                <Td>{item.bankName}</Td>
                <Td>{item.bankBranch}</Td>
                <Td>{item.accountHolder}</Td>
                <Td>{item.accountNo}</Td>
                <Td>{item.routingNo}</Td>
                <Td>{item.basics}</Td>
                <Td>{item.sGross}</Td>
                <Td>{item.netReceivable}</Td>
                <Td>{item.paymentMethod}</Td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};
export default OldBankPayrollSummaries;
