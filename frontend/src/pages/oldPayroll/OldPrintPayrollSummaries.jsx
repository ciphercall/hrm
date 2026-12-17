import { useState, useEffect } from 'react';
import Card from '../../components/ui/Card.jsx';
import Th from '../../components/ui/print-table/Th.jsx';
import Td from '../../components/ui/print-table/Td.jsx';

// Services
import PayrollService from '../../services/PayrollService.js';
import { Link, useSearchParams } from 'react-router-dom';
import Button from '../../components/ui/Button.jsx';
import LetterHead from '../../components/encaps/print/LetterHead.jsx';
import Tooltip from '../../components/ui/Tooltip.jsx';
import Icon from '../../components/ui/Icon.jsx';
import Signature from '../../components/ui/Signature.jsx';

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
];

const OldPrintPayrollSummaries = () => {
  // Employees list
  const [list, setList] = useState([]);

  // This gets the params from URL
  const [searchParams] = useSearchParams();
  const filterSector = searchParams.get('filterSector');
  const month = searchParams.get('month');
  const year = searchParams.get('year');

  // async function getAll(sp = null) {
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
  // }

  async function getAll() {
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
    }
  }

  function print() {
    window.print();
  }

  // Runs once, to get data
  useEffect(() => {
    // Call with params from URL
    getAll(searchParams);
  }, []);

  return (
    <div>
      <LetterHead />

      <div className='flex print:hidden gap-4'>
        <Button
          onClick={() => print()}
          text={'Print'}
          icon={'heroicons:printer'}
          className='bg-success-600 btn-sm'
          textColor='text-black'
        />
        <Link to='/old-payroll-summaries'>
          <Button
            text={'Go Back'}
            icon={'heroicons:arrow-left'}
            className='bg-primary-600 btn-sm'
            textColor='text-black'
          />
        </Link>
      </div>
      <h4>Salary Top Sheet</h4>
      <table className='mt-4 min-w-full border border-slate-600 table-fixed dark:border-slate-700 border-collapse'>
        <thead>
          <tr className='border border-slate-600 dark:border-slate-700'>
            {columns.map((column, i) => (
              <Th
                key={i}
                className='border border-slate-600 dark:border-slate-700'
              >
                {column}
              </Th>
            ))}
          </tr>
        </thead>
        <tbody className='bg-white divide-y divide-slate-100 dark:bg-slate-800 dark:divide-slate-700'>
          {list?.map((item, i) => (
            <tr
              className='border border-slate-600 dark:border-slate-700'
              key={i}
            >
              <td className='text-center pt-2 border border-slate-600 dark:border-slate-700'>
                {i + 1}
              </td>
              <td className='text-center pt-2 border border-slate-600 dark:border-slate-700'>
                {item?.sectorName}
              </td>
              <td className='text-center pt-2 border border-slate-600 dark:border-slate-700'>
                {item?.month}
              </td>
              <td className='text-center pt-2 border border-slate-600 dark:border-slate-700'>
                {item?.total_sGross}
              </td>
              <td className='text-center pt-2 border border-slate-600 dark:border-slate-700'>
                {item?.total_absenceDeduction}
              </td>
              <td className='text-center pt-2 border border-slate-600 dark:border-slate-700'>
                {item?.total_punishment}
              </td>
              <td className='text-center pt-2 border border-slate-600 dark:border-slate-700'>
                {item?.total_serviceBill}
              </td>
              <td className='text-center pt-2 border border-slate-600 dark:border-slate-700'>
                {item?.total_providentFund}
              </td>
              <td className='text-center pt-2 border border-slate-600 dark:border-slate-700'>
                {item?.total_loan}
              </td>
              <td className='text-center pt-2 border border-slate-600 dark:border-slate-700'>
                {item?.total_tax}
              </td>
              <td className='text-center pt-2 border border-slate-600 dark:border-slate-700'>
                {item?.total_netPay}
              </td>
              <td className='text-center pt-2 border border-slate-600 dark:border-slate-700'>
                {item?.total_messDeposit}
              </td>
              <td className='text-center pt-2 border border-slate-600 dark:border-slate-700'>
                {item?.total_others}
              </td>
              <td className='text-center pt-2 border border-slate-600 dark:border-slate-700'>
                {item?.total_mess}
              </td>

              <td className='text-center pt-2 border border-slate-600 dark:border-slate-700'>
                {item?.total_netReceivable}
              </td>
            </tr>
          ))}
          <tr className='border border-slate-600 dark:border-slate-700'>
            {/* Add border to each total cell */}
            <td className='text-center pt-2 border border-slate-600 dark:border-slate-700'></td>
            <td className='text-center pt-2 border border-slate-600 dark:border-slate-700'></td>
            <td className='text-center pt-2 border border-slate-600 dark:border-slate-700'></td>
            <td className='text-center pt-2 border border-slate-600 dark:border-slate-700'>
              {list?.reduce(
                (prev, curr) => prev + Number(curr?.total_sGross),
                0
              )}
            </td>
            <td className='text-center pt-2 border border-slate-600 dark:border-slate-700'>
              {list?.reduce(
                (prev, curr) => prev + Number(curr?.total_absenceDeduction),
                0
              )}
            </td>
            <td className='text-center pt-2 border border-slate-600 dark:border-slate-700'>
              {list?.reduce(
                (prev, curr) => prev + Number(curr?.total_punishment),
                0
              )}
            </td>
            <td className='text-center pt-2 border border-slate-600 dark:border-slate-700'>
              {list?.reduce(
                (prev, curr) => prev + Number(curr?.total_serviceBill),
                0
              )}
            </td>
            <td className='text-center pt-2 border border-slate-600 dark:border-slate-700'>
              {list?.reduce(
                (prev, curr) => prev + Number(curr?.total_providentFund),
                0
              )}
            </td>
            <td className='text-center pt-2 border border-slate-600 dark:border-slate-700'>
              {list?.reduce((prev, curr) => prev + Number(curr?.total_loan), 0)}
            </td>
            <td className='text-center pt-2 border border-slate-600 dark:border-slate-700'>
              {list?.reduce((prev, curr) => prev + Number(curr?.total_tax), 0)}
            </td>
            <td className='text-center pt-2 border border-slate-600 dark:border-slate-700'>
              {list?.reduce(
                (prev, curr) => prev + Number(curr?.total_netPay),
                0
              )}
            </td>
            <td className='text-center pt-2 border border-slate-600 dark:border-slate-700'>
              {list?.reduce(
                (prev, curr) => prev + Number(curr?.total_messDeposit),
                0
              )}
            </td>
            <td className='text-center pt-2 border border-slate-600 dark:border-slate-700'>
              {list?.reduce(
                (prev, curr) => prev + Number(curr?.total_others),
                0
              )}
            </td>
            <td className='text-center pt-2 border border-slate-600 dark:border-slate-700'>
              {list?.reduce((prev, curr) => prev + Number(curr?.total_mess), 0)}
            </td>

            <td className='text-center pt-2 border border-slate-600 dark:border-slate-700'>
              {list?.reduce(
                (prev, curr) => prev + Number(curr?.total_netReceivable),
                0
              )}
            </td>
          </tr>
        </tbody>
      </table>

      <div className='grid grid-cols-3 gap-6'>
        <div>
          <Signature name='Prepared By' />
        </div>
        <div>
          <Signature name='Authorized By' />
        </div>
        <div>
          <Signature name='Managing Director' />
        </div>
      </div>
    </div>
  );
};

export default OldPrintPayrollSummaries;
