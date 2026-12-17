import React, { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import Button from '../../components/ui/Button.jsx';
import dayjs from 'dayjs';

import PayrollService from '../../services/PayrollService.js';

import LetterHead from '../../components/encaps/print/LetterHead.jsx';
import Td from '../../components/ui/print-table/Td.jsx';
import Th from '../../components/ui/print-table/Th.jsx';
import Signature from '../../components/ui/Signature.jsx';

const columns = [
  'SN',
  'Employee Info',
  'Basics',
  'Houses',
  'Medicals',
  'Foods',
  'Gross',
  'Absent',
  'Abs Ded',
  'Emp Dep',
  'Net Salary',
  'Tax',
  'Svc Bill',
  'Loan',
  'Punish',
  'Others Rec',
  'Mess Dep',
  'Net Pay',
  'Meal Cost',
  'O Payable',
  'Adj.',
  'Net Rec',
  'Sign.',
];

const OldPrintPayrollSummariesDetails = () => {
  const [payrollInput, setPayrollInput] = useState([]);
  const [searchParams] = useSearchParams();
  const location = useLocation();

  function print() {
    window.print();
  }

  const [details, setDetails] = useState(null);

  async function getOne(id) {
    try {
      const data = await new PayrollService().getPayrollsWith(id);
      setDetails(data);
    } catch (err) {
      console.log(err);
    }
  }

  function sectorName() {
    if (payrollInput.length === 0) return null;
    return `, ${payrollInput?.[0]?.sector?.name}`;
  }

  function sectorId() {
    if (payrollInput.length === 0) return '';
    return payrollInput?.[0]?.sector?.id;
  }

  useEffect(() => {
    setPayrollInput([...location?.state]);
    // console.log(searchParams?.get('month'));
  }, []);

  // Filter for cash data
  const cashData = payrollInput.filter(
    (prl) => prl.paymentMethod === 'Cash' || prl.paymentMethod === 'cash'
  );

  // Filter for bank data
  const bankData = payrollInput.filter(
    (prl) => prl.paymentMethod === 'Bank' || prl.paymentMethod === 'bank'
  );

  // Calculate total for each column
  const calculateColumnTotal = (data, key) => {
    return data.reduce((total, prl) => total + Number(prl[key]), 0);
  };

  const calculateTotals = (data) => ({
    // basics: calculateColumnTotal(data, 'basics'),
    // houses: calculateColumnTotal(data, 'houses'),
    // medicals: calculateColumnTotal(data, 'medicals'),
    // foods: calculateColumnTotal(data, 'foods'),
    sGross: calculateColumnTotal(data, 'sGross'),
    absentDays: calculateColumnTotal(data, 'absentDays'),
    absenceDeduction: calculateColumnTotal(data, 'absenceDeduction'),
    providentFund: calculateColumnTotal(data, 'providentFund'),
    netSalary: calculateColumnTotal(data, 'netSalary'),
    tax: calculateColumnTotal(data, 'tax'),
    serviceBill: calculateColumnTotal(data, 'serviceBill'),
    loan: calculateColumnTotal(data, 'loan'),
    punishment: calculateColumnTotal(data, 'punishment'),
    others: calculateColumnTotal(data, 'others'),
    messDeposit: calculateColumnTotal(data, 'messDeposit'),

    netPay: calculateColumnTotal(data, 'netPay'),
    mess: calculateColumnTotal(data, 'mess'),
    othersPayable: calculateColumnTotal(data, 'othersPayable'),
    adjustment: calculateColumnTotal(data, 'adjustment'),
    netReceivable: calculateColumnTotal(data, 'netReceivable'),
  });

  const cashTotals = calculateTotals(cashData);
  const bankTotals = calculateTotals(bankData);

  // Calculate grand totals
  const grandTotals = {
    // basics: cashTotals.basics + bankTotals.basics,
    // houses: cashTotals.houses + bankTotals.houses,
    // medicals: cashTotals.medicals + bankTotals.medicals,
    // foods: cashTotals.foods + bankTotals.foods,
    sGross: cashTotals.sGross + bankTotals.sGross,
    absentDays: cashTotals.absentDays + bankTotals.absentDays,
    absenceDeduction: cashTotals.absenceDeduction + bankTotals.absenceDeduction,
    providentFund: cashTotals.providentFund + bankTotals.providentFund,
    netSalary: cashTotals.netSalary + bankTotals.netSalary,
    tax: cashTotals.tax + bankTotals.tax,
    serviceBill: cashTotals.serviceBill + bankTotals.serviceBill,
    loan: cashTotals.loan + bankTotals.loan,
    punishment: cashTotals.punishment + bankTotals.punishment,
    others: cashTotals.others + bankTotals.others,
    messDeposit: cashTotals.messDeposit + bankTotals.messDeposit,

    netPay: cashTotals.netPay + bankTotals.netPay,
    mess: cashTotals.mess + bankTotals.mess,
    othersPayable: cashTotals.othersPayable + bankTotals.othersPayable,
    adjustment: cashTotals.adjustment + bankTotals.adjustment,
    netReceivable: cashTotals.netReceivable + bankTotals.netReceivable,
  };

  // Helper function to render the table rows
  const renderTableRows = (data) => (
    <>
      {data.map((prl, i) => (
        <tr key={i}>
          <Td className='text-center'>{i + 1}</Td>
          <Td className='text-center text-xs'>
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
          </Td>
          <Td className='text-center'>{prl.basics}</Td>
          <Td className='text-center'>{prl.houses}</Td>
          <Td className='text-center'>{prl.medicals}</Td>
          <Td className='text-center'>{prl.foods}</Td>
          <Td className='text-center'>{prl.sGross}</Td>
          <Td className='text-center'>{prl.absentDays}</Td>
          <Td className='text-center'>{prl.absenceDeduction}</Td>
          <Td className='text-center'>{prl.providentFund}</Td>
          <Td className='text-center'>{prl.netSalary}</Td>
          <Td className='text-center'>{prl.tax}</Td>
          <Td className='text-center'>{prl.serviceBill}</Td>
          <Td className='text-center'>{prl.loan}</Td>
          <Td className='text-center'>{prl.punishment}</Td>
          <Td className='text-center'>{prl.others}</Td>
          <Td className='text-center'>{prl.messDeposit}</Td>

          <Td className='text-center'>{prl.netPay}</Td>
          <Td className='text-center'>{prl.mess}</Td>
          <Td className='text-center'>{prl.othersPayable}</Td>
          <Td className='text-center'>{prl.adjustment}</Td>
          <Td className='text-center'>{prl.netReceivable}</Td>
          <Td className='text-center'></Td>
        </tr>
      ))}
    </>
  );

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
        <Link
          to={`/old-payrolls-list?month=${searchParams?.get(
            'month'
          )}&sectorId=${searchParams.get('sectorId')}`}
        >
          <Button
            text='Go Back'
            icon='heroicons:arrow-left'
            className='btn-sm bg-primary-600'
            textColor='text-black'
          />
        </Link>
      </div>
      <br />
      <div className='my-4 text-center'>
        <span className='text-xl font-extrabold'>
          Payroll Summary for{' '}
          {dayjs(
            `${searchParams.get('year')}-${searchParams
              .get('month')
              .padStart(2, '0')}`
          ).format('MMMM YYYY')}
        </span>
        {sectorName() && (
          <h4 className='text-lg font-extrabold'>For {sectorName()}</h4>
        )}
      </div>

      {/* Bank Table */}
      {bankData.length > 0 && (
        <>
          <h5 className='my-4'>Bank Payments</h5>
          <table className='min-w-full divide-y divide-slate-100 table-fixed dark:divide-slate-700 print:text-black-500'>
            <thead className=' border-t border-slate-100 dark:border-slate-800 print:text-black-500'>
              <tr>
                {columns.map((column, i) => (
                  <Th key={i} scope='col' className='table-th'>
                    {column}
                  </Th>
                ))}
              </tr>
            </thead>
            <tbody className='bg-white divide-y divide-slate-100 dark:bg-slate-800 dark:divide-slate-700 print:text-black-500'>
              {renderTableRows(bankData)}
              <tr>
                <td></td>
                <td></td>
                <td></td>
                <td></td>
                <td></td>
                <td>Total:</td>

                {Object.keys(bankTotals).map((key, i) => (
                  <Td key={i} className='text-center text-xs'>
                    {bankTotals[key]}
                  </Td>
                ))}
              </tr>
            </tbody>
          </table>
        </>
      )}
      {/* Cash Table */}
      {cashData.length > 0 && (
        <>
          <h5 className='my-4'>Cash Payments</h5>
          <table className='min-w-full divide-y divide-slate-100 table-fixed dark:divide-slate-700 print:text-black-500'>
            <thead className=' border-t border-slate-100 dark:border-slate-800 print:text-black-500'>
              <tr>
                {columns.map((column, i) => (
                  <Th key={i} scope='col' className='table-th'>
                    {column}
                  </Th>
                ))}
              </tr>
            </thead>
            <tbody className='bg-white divide-y divide-slate-100 dark:bg-slate-800 dark:divide-slate-700 print:text-black-500'>
              {renderTableRows(cashData)}
              <tr>
                <td></td>
                <td></td>
                <td></td>
                <td></td>
                <td></td>
                <td>Total</td>
                {Object.keys(cashTotals).map((key, i) => (
                  <Td key={i} className='text-center text-xs'>
                    {cashTotals[key]}
                  </Td>
                ))}
              </tr>
            </tbody>
          </table>
        </>
      )}

      {/* Grand Total for All Columns */}
      <div className='my-4'>
        <strong>Grand Totals:</strong>
        <table className='min-w-full divide-y divide-slate-100 table-fixed dark:divide-slate-700 print:text-black-500'>
          <thead className=' border-t border-slate-100 dark:border-slate-800 print:text-black-500'>
            <tr>
              {columns.slice(2, -1).map((column, i) => (
                <Th key={i} scope='col' className='table-th'>
                  {column}
                </Th>
              ))}
            </tr>
          </thead>
          <tbody className='bg-white divide-y divide-slate-100 dark:bg-slate-800 dark:divide-slate-700 print:text-black-500'>
            <tr>
              <td></td>
              <td></td>
              <td></td>
              <td>G Total</td>
              {Object.keys(grandTotals).map((key, i) => (
                <Td key={i} className='text-center'>
                  {grandTotals[key]}
                </Td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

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

export default OldPrintPayrollSummariesDetails;
