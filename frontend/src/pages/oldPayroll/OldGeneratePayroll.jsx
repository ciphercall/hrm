import Button from '../../components/ui/Button.jsx';
import Select from '../../components/ui/Select.jsx';
import Card from '../../components/ui/Card.jsx';
import Textinput from '../../components/ui/Textinput.jsx';
import PayrollService from '../../services/PayrollService.js';
import SectorService from '../../services/SectorService.js';
import React, { useEffect, useState } from 'react';
import ReactSelect from 'react-select';
import { useNavigate } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import dayjs from 'dayjs';

// Redux
import { handleSidebarCollapsed } from '../../store/layout.js';
import { useDispatch } from 'react-redux';

// columns
const columns = [
  'SN',
  'Employee',
  'Info',
  'Basics',
  'Houses',
  'Medicals',
  'Foods',
  'Gross Salary',
  'Days',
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
  'Adj',
  'Net Receivable',
];

const OldGeneratePayroll = () => {
  const navigate = useNavigate();
  // Sectors list
  const [sectors, setSectors] = useState([]);
  // form states
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');
  const [sector, setSector] = useState(null);

  const [errors, setErrors] = useState([]);

  // Payroll input state
  const [payrollInput, setPayrollInput] = useState([]);
  const [bankPayrollInput, setBankPayrollInput] = useState([]);

  // UX states
  const [isLoading, setIsLoading] = useState(false);
  const [crLoading, setCrLoading] = useState(false);

  const dispatch = useDispatch();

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

  const updateBankPayrollInput = (i, newValue) => {
    const updated = bankPayrollInput.map((item, idx) => {
      if (idx === i) {
        return { ...newValue };
      } else {
        return { ...item };
      }
    });

    return updated;
  };

  // const handleBankChange = (e, index, fieldName) => {
  //   const newDetail = {
  //     ...bankPayrollInput[index],
  //     [fieldName]: e.target.value,
  //   };

  //   const {
  //     salary,
  //     netSalary,
  //     sGross,
  //     absenceDeduction,
  //     providentFund,
  //     tax,
  //     serviceBill,
  //     loan,
  //     punishment,
  //     mess,
  //     others,
  //     othersPayable,
  //     messDeposit,
  //     adjustment,
  //   } = newDetail;

  //   newDetail['netSalary'] = netSalary;

  //   newDetail['netPay'] =newDetail['netSalary'] - tax - serviceBill - loan - punishment + Number(adjustment);


  //   newDetail['netReceivable'] = newDetail['netSalary'] - tax - serviceBill - loan - punishment -
  //     mess -
  //     messDeposit +
  //     Number(others) -
  //     othersPayable  - Number(adjustment);

  //   return setBankPayrollInput(updateBankPayrollInput(index, newDetail));
  // };
  const handleChange = (e, index, fieldName) => {
    const newDetail = {
      ...payrollInput[index],
      [fieldName]: e.target.value,
    };

    // Extract the current values
    const {
      netSalary,
      tax,
      serviceBill,
      loan,
      punishment,
      mess,
      others,
      othersPayable,
      messDeposit,
      adjustment,
    } = newDetail;

      // Update netPay based on the changes
      newDetail['netPay'] =
      Number(netSalary) - Number(newDetail.serviceBill || 0) - Number(tax)  - Number(loan)  - Number(punishment) - Number(others) - Number(messDeposit) ;

    // Update netReceivable based on the changes
    newDetail['netReceivable'] =
      Number(netSalary) -
      Number(tax) -
      Number(newDetail.serviceBill || 0) - // Updated line
      Number(loan) -
      Number(punishment) -
      Number(mess) -
      Number(messDeposit) -
      Number(others) +
      Number(othersPayable) +
      Number(adjustment);
    return setPayrollInput(updatePayrollInput(index, newDetail));
  };

  const handleBankChange = (e, index, fieldName) => {
    const newDetail = {
      ...bankPayrollInput[index],
      [fieldName]: e.target.value,
    };

    // Extract the current values
    const {
      netSalary,
      tax,
      serviceBill,
      loan,
      punishment,
      mess,
      others,
      othersPayable,
      messDeposit,
      adjustment,
    } = newDetail;

    // Update netPay based on the changes
    newDetail['netPay'] =
      Number(netSalary) - Number(newDetail.serviceBill || 0) - Number(tax)  - Number(loan)  - Number(punishment) - Number(others) - Number(messDeposit) ;

    // Update netReceivable based on the changes
    newDetail['netReceivable'] =
      Number(netSalary) -
      Number(tax) -
      Number(newDetail.serviceBill || 0) - // Updated line
      Number(loan) -
      Number(punishment) -
      Number(mess) -
      Number(messDeposit) -
      Number(others) +
      Number(othersPayable) +
      Number(adjustment);

    return setBankPayrollInput(updateBankPayrollInput(index, newDetail));
  };


  async function generate(month, year, sectorId) {
    setIsLoading(true);
    try {
      const monthString = `${year}-${month}`;
      const data = await new PayrollService().generatePayroll(
        monthString,
        sectorId
      );

      const tempPayrollInput = data?.map((item) => ({
        ...item,
        serviceBill: item?.serviceBill || 0,
      }));

      const tempBank = tempPayrollInput?.filter(
        (item) => item?.paymentMethod?.toLowerCase() === 'bank'
      );
      const tempNonBank = tempPayrollInput?.filter(
        (item) => item?.paymentMethod?.toLowerCase() !== 'bank'
      );

      setBankPayrollInput(tempBank);
      setPayrollInput(tempNonBank);
      toast.success('Payroll generated!');
    } catch (err) {
      console.log(err);
      const errMsg =
        err?.response?.data?.message || err?.message || 'Something went wrong!';
      toast.error(errMsg);
    }
    setIsLoading(false);
  }

  async function init() {
    try {
      const secList = await new SectorService().options();
      setSectors(secList);
    } catch (err) {
      console.log(err);
    }
  }

  async function handleCreate() {
    setCrLoading(true);
    setErrors([]);
    try {
      const payload = {
        payroll: [...bankPayrollInput, ...payrollInput],
        sectorId: sector?.value,
        month: `${year}-${month}`,
      };

      await new PayrollService().makeDBEntries(payload);
      // Redirect to payroll summaries
      navigate('/old-payroll-summaries');
    } catch (err) {
      const msg =
        err?.response?.data?.message || err?.message || 'Something went wrong!';
      toast.error(msg);
      setErrors(err?.response?.data?.data?.errors);
      console.log(err);
    }
    setCrLoading(false);
  }

  useEffect(() => {
    init();
    dispatch(handleSidebarCollapsed(true));

    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, []);

  return (
    <div>
      <div className='flex justify-end my-2 gap-4'>
        <Link
          to={`/_print/old-payrollgenerateprint?sectorId=${sector?.value}&month=${month}&year=${year}`}
          state={[...bankPayrollInput, ...payrollInput]}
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
            className='btn-sm bg-primary-500'
          />
        </Link>
      </div>
      <br />
      <div className='p-4 border border-primary-500 rounded-md grid grid-cols-3'>
        <div className=''>
          <label className='form-label'>Select Sector</label>
          <ReactSelect
            className='react-select'
            classNamePrefix='select'
            options={sectors}
            value={sector}
            onChange={setSector}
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

        <div className='col-span-3 flex justify-end'>
          <Button
            text='Generate'
            className='bg-primary-500 btn-primary btn-sm'
            onClick={() => generate(month, year, sector?.value)}
            isLoading={isLoading}
            disabled={isLoading || !month || !year || !sector}
          />
        </div>
      </div>

      <Card title='Salary By Bank' noborder className='my-2'>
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
                  {bankPayrollInput.map((prl, i) => (
                    <tr key={i}>
                      <td className=''>{i + 1}</td>
                      <td className='text-center text-xs'>
                        {prl.employeeName}
                      </td>
                      <td className='text-center text-xs'>
                        {prl?.designation}-
                        {dayjs(prl?.doj).format('MMM D, YYYY')}
                      </td>
                      <td className=''>
                        <Textinput
                          placeholder='Basics'
                          value={parseInt(prl.basics)}
                        />
                      </td>
                      <td className=''>
                        <Textinput
                          placeholder='Houses'
                          value={parseInt(prl.houses)}
                        />
                      </td>
                      <td className=''>
                        <Textinput
                          placeholder='Medicals'
                          value={parseInt(prl.medicals)}
                        />
                      </td>
                      <td className=''>
                        <Textinput
                          placeholder='Foods'
                          value={parseInt(prl.foods)}
                        />
                      </td>
                      <td className='text-center text-xs'>
                        {parseInt(prl.sGross)}
                      </td>
                      <td className='text-center text-xs'>
                        P={prl.presentDays}, L={prl.leaves}, H={prl.holidays},
                        HP={prl?.holidayDuty}, A={prl.absentDays}, Total=
                        {Number(prl.presentDays) +
                          Number(prl.leaves) +
                          Number(prl.holidays) +
                          Number(prl.absentDays) +
                          Number(prl?.holidayDuty)}
                      </td>
                      <td className=''>
                        <Textinput
                          placeholder='Absence Deduction'
                          value={prl.absenceDeduction}
                        />
                      </td>
                      <td className=''>
                        <Textinput
                          placeholder='Provident Fund'
                          value={prl.providentFund}
                        />
                      </td>
                      <td className='text-center text-xs'>
                        {parseInt(prl.netSalary)}
                      </td>
                      <td className=''>
                        <Textinput
                          placeholder='Tax'
                          value={prl.tax}
                          onChange={(e) => handleBankChange(e, i, 'tax')}
                        />
                      </td>
                      <td className=''>
                      <Textinput
                          placeholder='Service Bill'
                          value={prl.serviceBill}
                          onChange={(e) => handleBankChange(e, i, 'serviceBill')} // For bank inputs
                        />
                      </td>
                      <td className=''>
                        <Textinput placeholder='Loan' value={prl.loan} />
                      </td>
                      <td className=''>
                        <Textinput
                          placeholder='Punishment'
                          value={prl.punishment}
                          onChange={(e) => handleBankChange(e, i, 'punishment')}
                        />
                      </td>
                      <td className=''>
                        <Textinput
                          placeholder='Others Rec'
                          value={prl.others}
                          onChange={(e) => handleBankChange(e, i, 'others')}
                        />
                      </td>
                       <td className=''>
                        <Textinput
                          placeholder='Mess Deposit'
                          value={prl.messDeposit}
                          onChange={(e) =>
                            handleBankChange(e, i, 'messDeposit')
                          }
                        />
                      </td>
                      <td>{prl.netPay}</td>
                      <td className=''>
                        <Textinput placeholder='Mess' value={prl.mess} />
                      </td>

                      <td className=''>
                        <Textinput
                          placeholder='Others Payable'
                          value={prl.othersPayable || 0}
                        />
                      </td>


                      <td className=''>
                        <Textinput
                          placeholder='Adjustment'
                          value={prl.adjustment}
                          onChange={(e) => handleBankChange(e, i, 'adjustment')}
                        />
                      </td>
                      <td className='text-center'>{prl.netReceivable}</td>
                    </tr>
                  ))}
                  <tr className='font-bold'>
                    <td className='font-bold px-2 py-2' colSpan='7'>
                      Total
                    </td>
                    <td className='text-center py-2'>
                      {bankPayrollInput?.reduce(
                        (prev, curr, idx) => (prev += Number(curr?.sGross)),
                        0
                      )}
                    </td>
                    <td className='text-center py-2'></td>
                    <td className='text-center py-2'>
                      {bankPayrollInput?.reduce(
                        (prev, curr, idx) =>
                          (prev += Number(curr?.absenceDeduction)),
                        0
                      )}
                    </td>
                    <td className='text-center py-2'>
                      {bankPayrollInput?.reduce(
                        (prev, curr, idx) =>
                          (prev += Number(curr?.providentFund)),
                        0
                      )}
                    </td>
                    <td></td>
                    <td className='text-center py-2'>
                      {bankPayrollInput?.reduce(
                        (prev, curr, idx) => (prev += Number(curr?.tax)),
                        0
                      )}
                    </td>
                    <td>
                      {bankPayrollInput?.reduce(
                        (prev, curr, idx) =>
                          (prev += Number(curr?.serviceBill)),
                        0
                      )}
                    </td>
                    <td className='text-center py-2'>
                      {bankPayrollInput?.reduce(
                        (prev, curr, idx) => (prev += Number(curr?.loan)),
                        0
                      )}
                    </td>
                    <td className='text-center py-2'>
                      {bankPayrollInput?.reduce(
                        (prev, curr, idx) => (prev += Number(curr?.punishment)),
                        0
                      )}
                    </td>
                    <td className='text-center py-2'>
                      {bankPayrollInput?.reduce(
                        (prev, curr, idx) => (prev += Number(curr?.others)),
                        0
                      )}
                    </td>
                    <td className='text-center py-2'>
                      {bankPayrollInput?.reduce(
                        (prev, curr, idx) =>
                          (prev += Number(curr?.messDeposit)),
                        0
                      )}
                    </td>
                    <td className='text-center py-2'>
                      {bankPayrollInput?.reduce(
                        (prev, curr) => (prev += Number(curr?.netPay)),
                        0
                      )}
                    </td>
                    <td className='text-center py-2'>
                      {bankPayrollInput?.reduce(
                        (prev, curr, idx) => (prev += Number(curr?.mess)),
                        0
                      )}
                    </td>

                    <td className='text-center py-2'>
                      {bankPayrollInput?.reduce(
                        (prev, curr, idx) =>
                          (prev += Number(curr?.othersPayable)),
                        0
                      )}
                    </td>

                    <td className='text-center py-2'>
                      {bankPayrollInput?.reduce(
                        (prev, curr, idx) => (prev += Number(curr?.adjustment)),
                        0
                      )}
                    </td>
                    <td className='text-center py-2'>
                      {bankPayrollInput?.reduce(
                        (prev, curr, idx) =>
                          (prev += Number(curr?.netReceivable)),
                        0
                      )}
                    </td>
                  </tr>
                  <tr>
                    {columns.map((column, i) => (
                      <td key={i} scope='col' className='table-th'>
                        {column}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </Card>

      <Card title='Salary By Cash & Others' noborder className='my-2'>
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
                      <td className=''>{i + 1}</td>
                      <td className='text-center text-xs'>
                        {prl.employeeName}
                      </td>
                      <td className='text-center text-xs'>
                        {prl?.designation}-
                        {dayjs(prl?.doj).format('MMM D, YYYY')}
                      </td>
                      <td className=''>
                        <Textinput
                          placeholder='Basics'
                          value={parseInt(prl.basics)}
                        />
                      </td>
                      <td className=''>
                        <Textinput
                          placeholder='Houses'
                          value={parseInt(prl.houses)}
                        />
                      </td>
                      <td className=''>
                        <Textinput
                          placeholder='Medicals'
                          value={parseInt(prl.medicals)}
                        />
                      </td>
                      <td className=''>
                        <Textinput
                          placeholder='Foods'
                          value={parseInt(prl.foods)}
                        />
                      </td>
                      <td className='text-center text-xs'>
                        {parseInt(prl.sGross)}
                      </td>
                      <td className='text-center text-xs'>
                        P={prl.presentDays}, L={prl.leaves}, H={prl.holidays},
                        HP={prl?.holidayDuty}, A={prl.absentDays}, Total=
                        {Number(prl.presentDays) +
                          Number(prl.leaves) +
                          Number(prl.holidays) +
                          Number(prl.absentDays) +
                          Number(prl?.holidayDuty)}
                      </td>
                      <td className=''>
                        <Textinput
                          placeholder='Absence Deduction'
                          value={prl.absenceDeduction}
                        />
                      </td>
                      <td className=''>
                        <Textinput
                          placeholder='Provident Fund'
                          value={prl.providentFund}
                        />
                      </td>
                      <td className='text-center text-xs'>
                        {parseInt(prl.netSalary)}
                      </td>
                      <td className=''>
                        <Textinput
                          placeholder='Tax'
                          value={prl.tax}
                          onChange={(e) => handleChange(e, i, 'tax')}
                        />
                      </td>
                      <td className=''>
                      <Textinput
                          placeholder='Service Bill'
                          value={prl.serviceBill}
                          onChange={(e) => handleChange(e, i, 'serviceBill')} // For non-bank inputs
                        />

                      </td>
                      <td className=''>
                        <Textinput placeholder='Loan' value={prl.loan} />
                      </td>
                      <td className=''>
                        <Textinput
                          placeholder='Punishment'
                          value={prl.punishment}
                          onChange={(e) => handleChange(e, i, 'punishment')}
                        />
                      </td>
                      <td className=''>
                        <Textinput
                          placeholder='Others Rec'
                          value={prl.others}
                          onChange={(e) => handleChange(e, i, 'others')}

                        />
                      </td>
                      <td className=''>
                        <Textinput
                          placeholder='Mess Deposit'
                          value={prl.messDeposit}
                          onChange={(e) => handleChange(e, i, 'messDeposit')}
                        />
                      </td>
                      <td>{prl.netPay}</td>
                      <td className=''>
                        <Textinput placeholder='Mess' value={prl.mess} />
                      </td>

                      <td className=''>
                        <Textinput
                          placeholder='Others Payable'
                          value={prl.othersPayable || 0}
                        />
                      </td>


                      <td className=''>
                        <Textinput
                          placeholder='Adjustment'
                          value={prl.adjustment}
                          onChange={(e) => handleChange(e, i, 'adjustment')}
                        />
                      </td>
                      <td className='text-center'>{prl.netReceivable}</td>
                    </tr>
                  ))}
                  <tr className='font-bold'>
                    <td className='font-bold px-2 py-2' colSpan='7'>
                      Total
                    </td>
                    <td className='text-center py-2'>
                      {payrollInput?.reduce(
                        (prev, curr, idx) => (prev += Number(curr?.sGross)),
                        0
                      )}
                    </td>
                    <td className='text-center py-2'></td>
                    <td className='text-center py-2'>
                      {payrollInput?.reduce(
                        (prev, curr, idx) =>
                          (prev += Number(curr?.absenceDeduction)),
                        0
                      )}
                    </td>
                    <td className='text-center py-2'>
                      {payrollInput?.reduce(
                        (prev, curr, idx) =>
                          (prev += Number(curr?.providentFund)),
                        0
                      )}
                    </td>
                    <td></td>
                    <td className='text-center py-2'>
                      {payrollInput?.reduce(
                        (prev, curr, idx) => (prev += Number(curr?.tax)),
                        0
                      )}
                    </td>
                    <td>
                      {payrollInput?.reduce(
                        (prev, curr, idx) =>
                          (prev += Number(curr?.serviceBill)),
                        0
                      )}
                    </td>
                    <td className='text-center py-2'>
                      {payrollInput?.reduce(
                        (prev, curr, idx) => (prev += Number(curr?.loan)),
                        0
                      )}
                    </td>
                    <td className='text-center py-2'>
                      {payrollInput?.reduce(
                        (prev, curr, idx) => (prev += Number(curr?.punishment)),
                        0
                      )}
                    </td>
                    <td className='text-center py-2'>
                      {payrollInput?.reduce(
                        (prev, curr, idx) => (prev += Number(curr?.others)),
                        0
                      )}
                    </td>
                    <td className='text-center py-2'>
                      {payrollInput?.reduce(
                        (prev, curr, idx) =>
                          (prev += Number(curr?.messDeposit)),
                        0
                      )}
                    </td>
                    <td className='text-center py-2'>
                      {payrollInput?.reduce(
                        (prev, curr) => (prev += Number(curr?.netPay)),
                        0
                      )}
                    </td>
                    <td className='text-center py-2'>
                      {payrollInput?.reduce(
                        (prev, curr, idx) => (prev += Number(curr?.mess)),
                        0
                      )}
                    </td>

                    <td className='text-center py-2'>
                      {payrollInput?.reduce(
                        (prev, curr, idx) =>
                          (prev += Number(curr?.othersPayable)),
                        0
                      )}
                    </td>

                    <td className='text-center py-2'>
                      {payrollInput?.reduce(
                        (prev, curr, idx) => (prev += Number(curr?.adjustment)),
                        0
                      )}
                    </td>
                    <td className='text-center py-2'>
                      {payrollInput?.reduce(
                        (prev, curr, idx) =>
                          (prev += Number(curr?.netReceivable)),
                        0
                      )}
                    </td>
                  </tr>
                  <tr>
                    {columns.map((column, i) => (
                      <td key={i} scope='col' className='table-th'>
                        {column}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </Card>

      {errors?.length > 0 ? (
        <div className='border border-red-500 rounded-md p-4 my-2'>
          {errors?.map((item) => (
            <p className='my-2 font-bold text-red-500'>{item}</p>
          ))}
        </div>
      ) : null}

      <div className='flex justify-end'>
        <Button
          text='Create'
          className='bg-primary-500 btn-primary'
          onClick={() => handleCreate()}
          isLoading={crLoading}
          disabled={crLoading || payrollInput.length === 0}
        />
      </div>
    </div>
  );
};

export default OldGeneratePayroll;
