import Loading from '../../components/Loading.jsx';
import Card from '../../components/ui/Card.jsx';
import PayrollService from '../../services/PayrollService.js';
import React, { useEffect, useState } from 'react';
import Icon from '../../components/ui/Icon.jsx';
import Tooltip from '../../components/ui/Tooltip.jsx';
import { Link } from 'react-router-dom';
import Button from '../../components/ui/Button.jsx';
import dayjs from 'dayjs';
import ReactSelect from 'react-select';
import Flatpickr from 'react-flatpickr';
import SectorService from '../../services/SectorService.js';
import Select from '../../components/ui/Select.jsx';

// Redux
import { handleSidebarCollapsed } from '../../store/layout.js';
import { useDispatch } from 'react-redux';
import QSURL from '../../services/QSURL.js';

const columns = [
  'SN',
  'Sector',
  'Month',
  'Total Gross',
  'Absence Deduction',
  'Punishment',
  'Service Bill',
  'Total Provident Fund',
  'Total Loan',
  'Total Tax',
  'Total Net Pay',
  'Total Mess Deposit',
  'Others Rec',
  'Total Mess',
  'Total Net Salary',
  'Actions',
];

const OldPayrollSummaries = () => {
  // state vars
  const [list, setList] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [sector, setSector] = useState(null);

  // Filtering state
  const [filterSector, setFilterSector] = useState(null);
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');

  // UX states
  const [isLoading, setIsLoading] = useState(false);

  const dispatch = useDispatch();

  async function getSupplements() {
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
  useEffect(() => {
    getAll(null, '', '');
    getSupplements();
    dispatch(handleSidebarCollapsed(true));

    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, []);

  // async function getAll(filterSector, month, year) {
  //   setIsLoading(true);
  //   try {
  //     const monthString = month && year ? `${year}-${month}` : '';
  //     const data = await new PayrollService().getPayrollSummaryGrouped(
  //       filterSector,
  //       monthString
  //     );

  //     setList(data);
  //   } catch (err) {
  //     console.log(err);
  //   }
  //   setIsLoading(false);
  // }

  async function getAll(filterSector = '', month = '', year = '') {
    setIsLoading(true);
    try {
      const data = await new PayrollService().getPayrollSummaryGrouped(
        filterSector || '',
        month || '',
        year || ''
      );

      setList(data || []);
    } catch (err) {
      console.log(err);
      setList([]);
    } finally {
      setIsLoading(false);
    }
  }

  if (isLoading) return <Loading />;

  return (
    <div>
      <h4>Search Payrol Summaries</h4>
      <div className='grid grid-cols-1 md:grid-cols-3 gap-2 rounded-xl p-4  shadow-neutral-400 my-4 border-[1px] border-primary-500'>
        <div className='z-10'>
          <label className='form-label'>Sector</label>
          <ReactSelect
            className='react-select'
            classNamePrefix='select'
            options={sectors}
            value={filterSector}
            onChange={setFilterSector}
          />
        </div>
        <Select
          label={'Select month'}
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
          label={'Select year'}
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
        <div className='flex items-end'>
          <Button
            className='btn btn-primary btn-sm'
            isLoading={isLoading}
            disabled={isLoading}
            // onClick={() => getAll(filterSector?.value, month, year)}

            // onClick={() => {
            //   console.log('FILTER VALUES =>', {
            //     sector: filterSector?.value,
            //     month,
            //     year,
            //   });
            onClick={() => {
              console.log('FULL filterSector =>', filterSector);
              console.log('FILTER VALUES =>', {
                sector: filterSector?.value ?? filterSector?.id ?? '',
                month,
                year,
              });
              getAll(filterSector?.value, month, year);
            }}
          >
            Search
          </Button>
        </div>
      </div>
      <div className='flex justify-end gap-4'>
        <Link
          to={new QSURL('/_print/old-payrollsummp')
            .append('filterSector', filterSector?.value)
            .append('month', month)
            .append('year', year)
            .get()}
        >
          <Button
            text={'Print'}
            icon={'heroicons:printer'}
            className='bg-success-600 btn-sm'
            textColor='text-black'
          />
        </Link>
        <Link to='/old-payroll'>
          <Button
            text='Back'
            icon='heroicons:arrow-left'
            className='btn-sm bg-primary-500 '
          />
        </Link>
      </div>
      <h4>Payroll Summaries</h4>
      <Card title='Payroll Summaries' noborder className='my-2'>
        <div className='overflow-x-auto -mx-6'>
          <div className='inline-block min-w-full align-middle'>
            <div className='overflow-hidden '>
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
                  {list?.map((item, i) => (
                    <tr className=''>
                      <td className='text-center pt-2'>{i + 1}</td>
                      <td className='text-center pt-2'>{item?.sectorName}</td>
                      <td className='text-center pt-2'>{item?.month}</td>
                      <td className='text-center pt-2'>{item?.total_sGross}</td>
                      <td className='text-center pt-2'>
                        {item?.total_absenceDeduction}
                      </td>
                      <td className='text-center pt-2'>
                        {item?.total_punishment}
                      </td>
                      <td className='text-center pt-2'>
                        {item?.total_serviceBill}
                      </td>
                      <td className='text-center pt-2'>
                        {item?.total_providentFund}
                      </td>
                      <td className='text-center pt-2'>{item?.total_loan}</td>
                      <td className='text-center pt-2'>{item?.total_tax}</td>
                      <td className='text-center pt-2'>{item?.total_netPay}</td>
                      <td className='text-center pt-2'>
                        {item?.total_messDeposit}
                      </td>
                      <td className='text-center pt-2'>{item?.total_others}</td>
                      <td className='text-center pt-2'>{item?.total_mess}</td>

                      <td className='text-center pt-2'>
                        {item?.total_netReceivable}
                      </td>
                      <td className='text-center pt-2'>
                        <div className='flex items-center gap-2'>
                          <Link
                            to={`/old-payrolls-list?month=${item?.month}&sectorId=${item?.sectorId}`}
                          >
                            <Tooltip
                              content='View'
                              placement='top'
                              arrow
                              animation='shift-away'
                              theme='success'
                            >
                              <button
                                type='button'
                                className={`action-btn bg-success-600`}
                              >
                                <Icon icon='heroicons:eye' />
                              </button>
                            </Tooltip>
                          </Link>
                          <Link
                            to={`/old-edit-payrolls?month=${item?.month}&sectorId=${item?.sectorId}`}
                          >
                            <Tooltip
                              content='View'
                              placement='top'
                              arrow
                              animation='shift-away'
                              theme='success'
                            >
                              <button
                                type='button'
                                className={`action-btn bg-warning-600`}
                              >
                                <Icon icon='heroicons:pencil-square' />
                              </button>
                            </Tooltip>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                  <tr className=''>
                    <td className='text-center pt-2'></td>
                    <td className='text-center pt-2'></td>
                    <td className='text-center pt-2'></td>
                    <td className='text-center pt-2'>
                      {list?.reduce(
                        (prev, curr, i) => prev + Number(curr?.total_sGross),
                        0
                      )}
                    </td>
                    <td className='text-center pt-2'>
                      {list?.reduce(
                        (prev, curr, i) =>
                          prev + Number(curr?.total_absenceDeduction),
                        0
                      )}
                    </td>{' '}
                    <td className='text-center pt-2'>
                      {list?.reduce(
                        (prev, curr, i) =>
                          prev + Number(curr?.total_punishment),
                        0
                      )}
                    </td>{' '}
                    <td className='text-center pt-2'>
                      {list?.reduce(
                        (prev, curr, i) =>
                          prev + Number(curr?.total_serviceBill),
                        0
                      )}
                    </td>
                    <td className='text-center pt-2'>
                      {list?.reduce(
                        (prev, curr, i) =>
                          prev + Number(curr?.total_providentFund),
                        0
                      )}
                    </td>
                    <td className='text-center pt-2'>
                      {list?.reduce(
                        (prev, curr, i) => prev + Number(curr?.total_loan),
                        0
                      )}
                    </td>
                    <td className='text-center pt-2'>
                      {list?.reduce(
                        (prev, curr, i) => prev + Number(curr?.total_tax),
                        0
                      )}
                    </td>
                    <td className='text-center pt-2'>
                      {list?.reduce(
                        (prev, curr, i) => prev + Number(curr?.total_netPay),
                        0
                      )}
                    </td>
                    <td className='text-center pt-2'>
                      {list?.reduce(
                        (prev, curr, i) =>
                          prev + Number(curr?.total_messDeposit),
                        0
                      )}
                    </td>
                    <td className='text-center pt-2'>
                      {list?.reduce(
                        (prev, curr, i) => prev + Number(curr?.total_others),
                        0
                      )}
                    </td>
                    <td className='text-center pt-2'>
                      {list?.reduce(
                        (prev, curr, i) => prev + Number(curr?.total_mess),
                        0
                      )}
                    </td>
                    <td className='text-center pt-2'>
                      {list?.reduce(
                        (prev, curr, i) =>
                          prev + Number(curr?.total_netReceivable),
                        0
                      )}
                    </td>
                    <td className='text-center pt-2'></td>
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

export default OldPayrollSummaries;
