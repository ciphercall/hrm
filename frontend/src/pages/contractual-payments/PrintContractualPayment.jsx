import { useState, useEffect } from 'react';
import Card from '@/components/ui/Card';
import Th from '@/components/ui/print-table/Th';
import Td from '@/components/ui/print-table/Td';

// Services
import ContractPaymentService from '@/services/ContractPaymentService';
import { Link, useSearchParams } from 'react-router-dom';
import Button from '@/components/ui/Button';
import LetterHead from '@/components/encaps/print/LetterHead';

const columns = [
  'ID',
  'Sector',
  'Billing Date',
  'W Start Date',
  'W End Date',
  'W Type',
  'T Meal Cost',
  'T Payment',
  'T O Payable',
  'T O Receivable',
  'T Net Payable',
  'Status',
];

const PrintContractualPayment = () => {
  const [list, setList] = useState([]);

  // This gets the params from URL
  const [searchParams] = useSearchParams();

  async function getAll(sp = null) {
    try {
      let filterSector, filterWorkerType, filterStatus, start, end;
      if (sp) {
        filterSector = sp.get('filterSector');
        filterWorkerType = sp.get('filterWorkerType');
        filterStatus = sp.get('filterStatus');
        start = sp.get('start');
        end = sp.get('end');
      }
      const data = await new ContractPaymentService().getAll(
        filterSector,
        filterWorkerType,
        filterStatus,
        start,
        end
      );
      setList(data);
    } catch (err) {
      console.log(err);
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

  // Calculate totals
  const totals = {
    totalMealCost: 0,
    totalPayment: 0,
    totalOthersPayable: 0,
    totalOthersReceivable: 0,
    totalNetPayable: 0,
  };

  // list.forEach((cwp) => {
  //   totals.totalMealCost += cwp.totalMealCost || 0;
  //   totals.totalPayment += cwp.totalPayment || 0;
  //   totals.totalOthersPayable += cwp.totalOthersPayable || 0;
  //   totals.totalOthersReceivable += cwp.totalOthersReceivable || 0;
  //   totals.totalNetPayable += cwp.totalNetPayable || 0;
  // });

  list.forEach((cwp) => {
    totals.totalMealCost += Number(cwp.totalMealCost || 0);
    totals.totalPayment += Number(cwp.totalPayment || 0);
    totals.totalOthersPayable += Number(cwp.totalOthersPayable || 0);
    totals.totalOthersReceivable += Number(cwp.totalOthersReceivable || 0);
    totals.totalNetPayable += Number(cwp.totalNetPayable || 0);
  });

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
        <Link to='/contractual-payments'>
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
          {list.map((cwp, i) => (
            <tr key={i}>
              <Td>{cwp.id}</Td>
              <Td>{cwp?.sectors?.map((sec) => sec?.name)?.join(', ')}</Td>
              <Td>{cwp.billingDate}</Td>
              <Td>{cwp.workStartDate}</Td>
              <Td>{cwp.workEndDate}</Td>
              <Td>{cwp.workerType}</Td>
              <Td>{cwp.totalMealCost}</Td>
              <Td>{cwp.totalPayment}</Td>
              <Td>{cwp.totalOthersPayable}</Td>
              <Td>{cwp.totalOthersReceivable}</Td>
              <Td>{cwp.totalNetPayable}</Td>
              <Td>{cwp.status}</Td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan='6' className='text-center font-bold'>
              Total:
            </td>
            {/* <td className='text-center font-bold'>{totals.totalMealCost}</td>
            <td className='text-center font-bold'>{totals.totalPayment}</td>
            <td className='text-center font-bold'>
              {totals.totalOthersPayable}
            </td>
            <td className='text-center font-bold'>
              {totals.totalOthersReceivable}
            </td>
            <td className='text-center font-bold'>{totals.totalNetPayable}</td> */}

            <td className='text-center font-bold'>
              {totals.totalMealCost.toLocaleString()}
            </td>
            <td className='text-center font-bold'>
              {totals.totalPayment.toLocaleString()}
            </td>
            <td className='text-center font-bold'>
              {totals.totalOthersPayable.toLocaleString()}
            </td>
            <td className='text-center font-bold'>
              {totals.totalOthersReceivable.toLocaleString()}
            </td>
            <td className='text-center font-bold'>
              {totals.totalNetPayable.toLocaleString()}
            </td>

            <td></td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
};

export default PrintContractualPayment;
