import { useState, useEffect } from 'react';
import Card from '../../components/ui/Card.jsx';
import Th from '../../components/ui/print-table/Th.jsx';
import Td from '../../components/ui/print-table/Td.jsx';

// Services
import PayrollService from '../../services/PayrollService.js';
import { Link, useSearchParams } from 'react-router-dom';
import Button from '../../components/ui/Button.jsx';
import LetterHead from '../../components/encaps/print/LetterHead.jsx';

const columns = [
  'ID',
  'Employee',
  'Sector',
  'Month',
  'Basic',
  'House',
  'Medical',
  'Food',
  'Mess',
  'Mess Deposit',
  'Absence Days',
  'Absence Deduction',
  'Provident Fund',
  'Punishment',
  'Service Bill',
  'Tax',
  'loan',
  'Net Salary',
  'Net Pay',
  'Net Receivable',
  'Others',
  'Others Payable',
  'Status',
];

const OldPrintPayrolls = () => {
  // Employees list
  const [payrolls, setPayrolls] = useState([]);

  // This gets the params from URL
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  async function getAll(sp = null) {
    try {
      // Declare variables like this
      let filterEmployee,
        filterSector,
        filterServiceBill,
        filterStatus,
        page = 1, // Default to page 1 (1-based)
        limit = 2000;
      // if sp exists then take the values conditionally
      if (sp) {
        filterEmployee = sp.get('filterEmployee');
        filterSector = sp.get('filterSector');
        filterServiceBill = sp.get('filterServiceBill');
        filterStatus = sp.get('filterStatus');
      }
      const data = await new PayrollService().getAll(
        filterEmployee,
        filterSector,
        filterServiceBill,
        filterStatus,
        page, // Pass 1-based page to API
        limit
      );
      // setPayrolls(data);
      setPayrolls(data.mergedData);
      setError(null);
    } catch (err) {
      console.log(err);
      setError('Failed to fetch Payrolls data');
    } finally {
      setLoading(false);
    }
  }

  function print() {
    window.print();
  }

  // Runs once, to get data
  useEffect(() => {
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
        <Link to='/old-payroll'>
          <Button
            text={'Go Back'}
            icon={'heroicons:arrow-left'}
            className='bg-primary-600 btn-sm'
            textColor='text-black'
          />
        </Link>
      </div>

      <table className='mt-4 min-w-full border border-slate-600 table-fixed dark:border-slate-700 border-collapse'>
        <thead>
          <tr>
            {columns.map((column, i) => (
              <Th key={i}>{column}</Th>
            ))}
          </tr>
        </thead>
        <tbody className='bg-white'>
          {payrolls.map((pay, i) => (
            <tr key={i}>
              <Td>{pay.id}</Td>
              <Td>{pay.employee?.first_name}</Td>
              <Td>{pay.sector?.name}</Td>
              <Td>{pay.month}</Td>
              <Td>{pay.basics}</Td>
              <Td>{pay.houses}</Td>
              <Td>{pay.medicals}</Td>
              <Td>{pay.foods}</Td>
              <Td>{pay.mess}</Td>
              <Td>{pay.messDeposit}</Td>
              <Td>{pay.absentDays}</Td>
              <Td>{pay.absenceDeduction}</Td>
              <Td>{pay.providentFund}</Td>
              <Td>{pay.punishment}</Td>
              <Td>{pay.serviceBill}</Td>
              <Td>{pay.tax}</Td>
              <Td>{pay.loan}</Td>
              <Td>{pay.netSalary}</Td>
              <Td>{pay.netPay}</Td>
              <Td>{pay.netReceivable}</Td>
              <Td>{pay.others}</Td>
              <Td>{pay.othersPayable}</Td>
              <Td>{pay.status}</Td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default OldPrintPayrolls;
