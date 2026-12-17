import Button from '../../components/ui/Button.jsx';
import Select from '../../components/ui/Select.jsx';
import Card from '../../components/ui/Card.jsx';
import Textinput from '../../components/ui/Textinput.jsx';
import PayrollService from '../../services/PayrollService.js';
import SectorService from '../../services/SectorService.js';
import React, { useEffect, useState } from 'react';
import ReactSelect from 'react-select';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Loading from '../../components/Loading.jsx';
import { Link } from 'react-router-dom';

// columns
const columns = [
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
  'Net Pay',
  'Meal Cost',
  'Others',
  'Others Payable',
  'Mess Deposit',
  'Net Receivable'
];

const OldUpdatePayrolls = () => {
  const navigate = useNavigate();

  const [searchParams] = useSearchParams();

  // Sectors list
  const [sectors, setSectors] = useState([]);
  // form states
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');
  const [sector, setSector] = useState(null);

  // Payroll input state
  const [payrollInput, setPayrollInput] = useState([]);

  // UX states
  const [isLoading, setIsLoading] = useState(false);
  const [isGetLoading, setIsGetLoading] = useState(false);

  const updatePayrollInput = (i, newValue) => {
    const updated = payrollInput.map((item, idx) => {
      if (idx === i) {
        return { ...newValue };
      } else {
        return { ...item };
      }
    });

    return updated;
  };

  const handleChange = (e, index, fieldName) => {
    const newDetail = {
      ...payrollInput[index],
      [fieldName]: e.target.value
    };

    const {
      sGross,
      absenceDeduction,
      providentFund,
      tax,
      serviceBill,
      loan,
      punishment,
      mess,
      others,
      othersPayable,
      messDeposit
    } = newDetail;

    newDetail['netSalary'] = sGross - absenceDeduction - providentFund;
    newDetail['netPay'] =
      newDetail['netSalary'] - tax - serviceBill - loan - punishment;
    newDetail['netReceivable'] =
      newDetail['netPay'] - mess - messDeposit + Number(others) - othersPayable;

    return setPayrollInput(updatePayrollInput(index, newDetail));
  };

  async function init() {
    try {
      const secList = await new SectorService().options();
      setSectors(secList);
    } catch (err) {
      console.log(err);
    }
  }

  async function getAll(sp) {
    setIsLoading(true);
    try {
      const month = sp.get('month'),
        sectorId = sp.get('sectorId');
      const data = await new PayrollService().getPayrollsWith(month, sectorId);

      setPayrollInput(data);
    } catch (err) {
      console.log(err);
    }
    setIsLoading(false);
  }

  async function handleUpdate() {
    setIsLoading(true);
    try {
      const payload = {
        payrolls: payrollInput
      };

      await new PayrollService().updatePayrolls(payload);
      navigate('/old-payroll-summaries');
    } catch (err) {
      console.log(err);
    }
    setIsLoading(false);
  }

  useEffect(() => {
    getAll(searchParams);
    init();
  }, []);

  if (isGetLoading) return <Loading />;

  return (
    <div>
     <div className='flex justify-end'>
        <Link to='/old-payroll-summaries'>
          <Button
            text='Back'
            icon='heroicons:arrow-left'
            className='btn-sm bg-primary-500 '
          />
        </Link>
      </div>
      <h4>Update Payrolls</h4>

      <Card title='Update Payrolls' noborder className='my-2'>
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
                  {payrollInput.map((prl, i) => (
                    <tr key={i}>
                      <td className='text-center'>{prl.employeeId}</td>
                      <td className=''>
                        <Textinput
                          placeholder='Basics'
                          value={prl.basics}
                          onChange={e => handleChange(e, i, '')}
                        />
                      </td>
                      <td className=''>
                        <Textinput
                          placeholder='Houses'
                          value={prl.houses}
                          onChange={e => handleChange(e, i, '')}
                        />
                      </td>
                      <td className=''>
                        <Textinput
                          placeholder='Medicals'
                          value={prl.medicals}
                          onChange={e => handleChange(e, i, '')}
                        />
                      </td>
                      <td className=''>
                        <Textinput
                          placeholder='Foods'
                          value={prl.foods}
                          onChange={e => handleChange(e, i, '')}
                        />
                      </td>
                      <td className='text-center'>{prl.sGross}</td>
                      <td className='text-center'>{prl.absentDays}</td>
                      <td className=''>
                        <Textinput
                          placeholder='Absence Deduction'
                          value={prl.absenceDeduction}
                          onChange={e => handleChange(e, i, 'absenceDeduction')}
                        />
                      </td>
                      <td className=''>
                        <Textinput
                          placeholder='Provident Fund'
                          value={prl.providentFund}
                          onChange={e => handleChange(e, i, 'providentFund')}
                        />
                      </td>
                      <td className=''>{prl.netSalary}</td>
                      <td className=''>
                        <Textinput
                          placeholder='Tax'
                          value={prl.tax}
                          onChange={e => handleChange(e, i, 'tax')}
                        />
                      </td>
                      <td className=''>
                        <Textinput
                          placeholder='Service Bill'
                          value={prl.serviceBill}
                          onChange={e => handleChange(e, i, 'serviceBill')}
                        />
                      </td>
                      <td className=''>
                        <Textinput
                          placeholder='Loan'
                          value={prl.loan}
                          onChange={e => handleChange(e, i, 'loan')}
                        />
                      </td>
                      <td className=''>
                        <Textinput
                          placeholder='Punishment'
                          value={prl.punishment}
                          onChange={e => handleChange(e, i, 'punishment')}
                        />
                      </td>
                      <td>{prl.netPay}</td>
                      <td className=''>
                        <Textinput
                          placeholder='Mess'
                          value={prl.mess}
                          onChange={e => handleChange(e, i, 'mess')}
                        />
                      </td>
                      <td className=''>
                        <Textinput
                          placeholder='Others'
                          value={prl.others}
                          onChange={e => handleChange(e, i, 'others')}
                        />
                      </td>
                      <td className=''>
                        <Textinput
                          placeholder='Others Payable'
                          value={prl.othersPayable}
                          onChange={e => handleChange(e, i, 'othersPayable')}
                        />
                      </td>
                      <td className=''>
                        <Textinput
                          placeholder='Mess Deposit'
                          value={prl.messDeposit}
                          onChange={e => handleChange(e, i, 'messDeposit')}
                        />
                      </td>

                      <td className='text-center'>{prl.netReceivable}</td>
                    </tr>
                  ))}
                  <tr className='font-bold'>
                    <td className='text-center font-bold py-2' colSpan='5'>
                      Total
                    </td>
                    <td className='text-center py-2'>
                      {payrollInput?.reduce(
                        (prev, curr, idx) => (prev += curr?.sGross),
                        0
                      )}
                    </td>
                    <td className='text-center py-2'></td>
                    <td className='text-center py-2'></td>
                    <td className='py-2'>
                      {payrollInput?.reduce(
                        (prev, curr, idx) => (prev += curr?.providentFund),
                        0
                      )}
                    </td>
                    <td></td>
                    <td className='py-2'>
                      {payrollInput?.reduce(
                        (prev, curr, idx) => (prev += curr?.tax),
                        0
                      )}
                    </td>
                    <td></td>
                    <td className='py-2'>
                      {payrollInput?.reduce(
                        (prev, curr, idx) => (prev += curr?.loan),
                        0
                      )}
                    </td>
                    <td className='py-2'></td>
                    <td className='py-2'></td>
                    <td className='py-2'>
                      {payrollInput?.reduce(
                        (prev, curr, idx) => (prev += curr?.mess),
                        0
                      )}
                    </td>
                    <td className='py-2'></td>
                    <td className='py-2'></td>
                    <td className='py-2'>
                      {payrollInput?.reduce(
                        (prev, curr, idx) => (prev += curr?.messDeposit),
                        0
                      )}
                    </td>
                    <td className='text-center py-2'>
                      {payrollInput?.reduce(
                        (prev, curr, idx) => (prev += curr?.netReceivable),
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

      <div className='flex justify-end'>
        <Button
          text='Update'
          className='bg-primary-500 btn-primary'
          onClick={() => handleUpdate()}
          isLoading={isLoading}
          disabled={isLoading || payrollInput.length === 0}
        />
      </div>
    </div>
  );
};

export default OldUpdatePayrolls;
