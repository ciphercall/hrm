import Button from '../../components/ui/Button.jsx';
import Select from '../../components/ui/Select.jsx';
import Card from '../../components/ui/Card.jsx';
import Textinput from '../../components/ui/Textinput.jsx';
import PayrollService from '../../services/PayrollService.js';
import { getErrorMessage } from '@/lib/errorEnvelope';
import SectorService from '../../services/SectorService.js';
import React, { useEffect, useState } from 'react';
import ReactSelect from 'react-select';
import { Link, useSearchParams } from 'react-router-dom';
import Loading from '../../components/Loading.jsx';
import dayjs from 'dayjs';
import Alert from '../../components/ui/Alert.jsx';
import { toast } from 'react-toastify';

// Redux
import { handleSidebarCollapsed } from '../../store/layout.js';
import { useDispatch } from 'react-redux';

// columns
const columns = [
  'SN',
  'Employee',
  'Basics',
  'Houses',
  'Medicals',
  'Foods',
  'Gross Salary',
  'Absent Days',
  'Absence Deduction',
  'Provident Fund',
  'Net Salary',
  'Tax Deduction',
  'Service Bill',
  'Loan',
  'Punishment',
  'Others Rec',
  'Mess Deposit',
  'Net Pay',
  'Meal Cost',
  'Others Payable',
  'Adjustment',
  'Net Receivable',
];

const OldViewPayrollTable = () => {
  const [searchParams] = useSearchParams();

  const [sectors, setSectors] = useState([]);

  const [payrollInput, setPayrollInput] = useState([]);

  // Form
  const [status, setStatus] = useState('');
  const [ogStatus, setOGStatus] = useState('');

  // UX states
  const [isLoading, setIsLoading] = useState(false);
  const [crLoading, setCrLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const dispatch = useDispatch();

  async function getAll(sp) {
    setIsLoading(true);
    try {
      const month = sp.get('month'),
        sectorId = sp.get('sectorId');
      const data = await new PayrollService().getPayrollsWith(month, sectorId);

      const localStatus = data[0]?.status;
      setOGStatus(localStatus);
      setStatus(localStatus);

      setPayrollInput(data);
    } catch (err) {
      console.log(err);
    }
    setIsLoading(false);
  }

  async function updateStatus(status) {
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      if (ogStatus === 'approved') throw new Error('Already Approved!');

      const data = await new PayrollService().updatePayrollsStatus(
        status,
        searchParams.get('month'),
        searchParams.get('sectorId')
      );

      toast.success(data);

      setOGStatus(status);
      await getAll();
    } catch (err) {
      console.log(err);

      const errMsg = getErrorMessage(err, 'The payroll action failed. Check the highlighted fields and try again.');
      toast.error(errMsg);
      setError(errMsg);
    }
    setLoading(false);
  }

  function sectorName() {
    if (payrollInput.length === 0) return null;
    return `, ${payrollInput?.[0]?.sector?.name}`;
  }

  useEffect(() => {
    getAll(searchParams);

    dispatch(handleSidebarCollapsed(true));

    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, []);

  if (isLoading) return <Loading />;

  return (
    <div>
      <div className='flex justify-end gap-4'>
        <Link
          to={`/_print/old-viewpaysumprintd?month=${searchParams?.get(
            'month'
          )}&sectorId=${searchParams.get('sectorId')}`}
          state={[...payrollInput]}
        >
          <Button
            text={'Print'}
            icon={'heroicons:printer'}
            className='bg-success-600 btn-sm'
            textColor='text-black'
          />
        </Link>
        <Link to='/old-payroll-summaries'>
          <Button
            text='Back'
            icon='heroicons:arrow-left'
            className='btn-sm bg-primary-500 '
          />
        </Link>
      </div>
      <h4>
        Payrolls for {dayjs(searchParams?.get('month')).format('MMMM, YYYY')}
        {sectorName()}
      </h4>

      <div className='grid grid-cols-1 md:grid-cols-2 gap-2 rounded-xl p-4  shadow-neutral-400 my-4 border-[1px] border-primary-500'>
        <Select
          options={['Approved', 'Pending', 'Declined'].map((item) => ({
            label: item,
            value: item?.toLowerCase(),
          }))}
          disabled={ogStatus === 'approved'}
          label='Status'
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        />

        <div></div>

        <div className='flex items-end'>
          <Button
            className='btn btn-primary btn-sm'
            disabled={ogStatus === 'approved'}
            isLoading={loading}
            onClick={() => updateStatus(status)}
          >
            Update Status
          </Button>
        </div>
      </div>

      <Card title='Payrolls' noborder className='my-2'>
        <div className='overflow-x-auto -mx-6'>
          <div className='inline-block min-w-full align-middle'>
            <div className='overflow-hidden'>
              <table className='min-w-full divide-y divide-slate-100 table-fixed dark:divide-slate-700'>
                <thead className=' border-t border-slate-100 dark:border-slate-800'>
                  <tr>
                    {columns.map((column, i) => (
                      <th key={i} scope='col' className='table-th'>
                        {column}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className='bg-white divide-y divide-slate-100 dark:bg-slate-800 dark:divide-slate-700'>
                  {payrollInput.map((prl, i) => (
                    <tr key={i}>
                      <td className=' border  text-center text-xs text-gray-900 dark:text-gray-100'>
                        {i + 1}
                      </td>
                      <td className='border text-center text-xs text-gray-900 dark:text-gray-100'>
                        ({prl?.employee?.emp_id}) {prl?.employee?.first_name}{' '}
                        {prl?.employee?.last_name}{' '}
                        <div>
                          D:
                          {prl?.designation?.name || 'Na'}
                        </div>
                        <div>
                          {/* J:
                          {new Date(prl?.employee?.doj).toLocaleDateString(
                            'en-GB'
                          )} */}
                          J: {new Date(prl?.jDate).toLocaleDateString('en-GB', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric'
                          })}
                        </div>
                      </td>

                      <td className='border text-center text-xs text-gray-900 dark:text-gray-100'>
                        {prl.basics}
                      </td>
                      <td className=' border  text-center text-xs text-gray-900 dark:text-gray-100'>
                        {prl.houses}
                      </td>
                      <td className=' border  text-center text-xs text-gray-900 dark:text-gray-100'>
                        {prl.medicals}
                      </td>
                      <td className=' border  text-center text-xs text-gray-900 dark:text-gray-100'>
                        {prl.foods}
                      </td>
                      <td className=' border  text-center text-xs text-gray-900 dark:text-gray-100'>
                        {prl.sGross}
                      </td>
                      <td className=' border  text-center text-xs text-gray-900 dark:text-gray-100'>
                        {prl.absentDays}
                      </td>
                      <td className=' border  text-center text-xs text-gray-900 dark:text-gray-100'>
                        {prl.absenceDeduction}
                      </td>
                      <td className=' border  text-center text-xs text-gray-900 dark:text-gray-100'>
                        {prl.providentFund}
                      </td>
                      <td className=' border  text-center text-xs text-gray-900 dark:text-gray-100'>
                        {prl.netSalary}
                      </td>
                      <td className='border  text-center text-xs text-gray-900 dark:text-gray-100'>
                        {prl.tax}
                      </td>
                      <td className=' border  text-center text-xs text-gray-900 dark:text-gray-100'>
                        {prl.serviceBill}
                      </td>
                      <td className=' border  text-center text-xs text-gray-900 dark:text-gray-100'>
                        {prl.loan}
                      </td>
                      <td className=' border  text-center text-xs text-gray-900 dark:text-gray-100'>
                        {prl.punishment}
                      </td>
                      <td className=' border  text-center text-xs text-gray-900 dark:text-gray-100'>
                        {prl.others}
                      </td>
                      <td className=' border  text-center text-xs text-gray-900 dark:text-gray-100'>
                        {prl.messDeposit}
                      </td>
                      <td className=' border  text-center text-xs text-gray-900 dark:text-gray-100'>
                        {prl.netPay}
                      </td>
                      <td className=' border  text-center text-xs text-gray-900 dark:text-gray-100'>
                        {prl.mess}
                      </td>

                      <td className=' border  text-center text-xs text-gray-900 dark:text-gray-100'>
                        {prl.othersPayable}
                      </td>

                      <td className=' border  text-center text-xs text-gray-900 dark:text-gray-100'>
                        {prl.adjustment}
                      </td>
                      <td className=' border  text-center text-xs text-gray-900 dark:text-gray-100'>
                        {prl.netReceivable}
                      </td>
                    </tr>
                  ))}
                  <tr>
                    {columns.map((column, i) => (
                      <th key={i} scope='col' className='table-th'>
                        {column}
                      </th>
                    ))}
                  </tr>
                  <tr className='font-bold'>
                    <td className='text-center font-bold border' colSpan='6'>
                      Total
                    </td>
                    <td className='text-center border text-xs text-gray-900 dark:text-gray-100 '>
                      {payrollInput?.reduce(
                        (prev, curr, idx) => (prev += Number(curr?.sGross)),
                        0
                      )}
                    </td>
                    <td className='text-center border text-xs text-gray-900 dark:text-gray-100'>
                      {payrollInput?.reduce(
                        (prev, curr, idx) => (prev += Number(curr?.absentDays)),
                        0
                      )}
                    </td>
                    <td className='text-center border text-xs text-gray-900 dark:text-gray-100'>
                      {payrollInput?.reduce(
                        (prev, curr, idx) =>
                          (prev += Number(curr?.absenceDeduction)),
                        0
                      )}
                    </td>
                    <td className='text-center border text-xs text-gray-900 dark:text-gray-100'>
                      {payrollInput?.reduce(
                        (prev, curr, idx) =>
                          (prev += Number(curr?.providentFund)),
                        0
                      )}
                    </td>
                    <td className='text-center border text-xs text-gray-900 dark:text-gray-100'>
                      {payrollInput?.reduce(
                        (prev, curr, idx) => (prev += Number(curr?.netSalary)),
                        0
                      )}
                    </td>
                    <td className='text-center border text-xs text-gray-900 dark:text-gray-100'>
                      {payrollInput?.reduce(
                        (prev, curr, idx) => (prev += Number(curr?.tax)),
                        0
                      )}
                    </td>
                    <td className='text-center border text-xs text-gray-900 dark:text-gray-100'>
                      {payrollInput?.reduce(
                        (prev, curr, idx) =>
                          (prev += Number(curr?.serviceBill)),
                        0
                      )}
                    </td>
                    <td className='text-center border text-xs text-gray-900 dark:text-gray-100'>
                      {payrollInput?.reduce(
                        (prev, curr, idx) => (prev += Number(curr?.loan)),
                        0
                      )}
                    </td>
                    <td className='text-center border text-xs text-gray-900 dark:text-gray-100'>
                      {payrollInput?.reduce(
                        (prev, curr, idx) => (prev += Number(curr?.punishment)),
                        0
                      )}
                    </td>
                    <td className='text-center border text-xs text-gray-900 dark:text-gray-100'>
                      {payrollInput?.reduce(
                        (prev, curr, idx) => (prev += Number(curr?.others)),
                        0
                      )}
                    </td>
                    <td className='text-center border text-xs text-gray-900 dark:text-gray-100'>
                      {payrollInput?.reduce(
                        (prev, curr, idx) =>
                          (prev += Number(curr?.messDeposit)),
                        0
                      )}
                    </td>
                    <td className='text-center border text-xs text-gray-900 dark:text-gray-100'>
                      {payrollInput?.reduce(
                        (prev, curr, idx) => (prev += Number(curr?.netPay)),
                        0
                      )}
                    </td>
                    <td className='text-center border text-xs text-gray-900 dark:text-gray-100'>
                      {payrollInput?.reduce(
                        (prev, curr, idx) => (prev += Number(curr?.mess)),
                        0
                      )}
                    </td>

                    <td className='text-center border text-xs text-gray-900 dark:text-gray-100'>
                      {payrollInput?.reduce(
                        (prev, curr, idx) =>
                          (prev += Number(curr?.othersPayable)),
                        0
                      )}
                    </td>

                    <td className='text-center border text-xs text-gray-900 dark:text-gray-100'>
                      {payrollInput?.reduce(
                        (prev, curr, idx) => (prev += Number(curr?.adjustment)),
                        0
                      )}
                    </td>
                    <td className='text-center border text-xs text-gray-900 dark:text-gray-100'>
                      {payrollInput?.reduce(
                        (prev, curr, idx) =>
                          (prev += Number(curr?.netReceivable)),
                        0
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default OldViewPayrollTable;
