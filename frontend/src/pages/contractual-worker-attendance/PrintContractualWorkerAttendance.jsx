import { useState, useEffect } from 'react';
import Card from '@/components/ui/Card';
import Th from '@/components/ui/print-table/Th';
import Td from '@/components/ui/print-table/Td';

// Services
import WorkerAttendanceService from '@/services/WorkerAttendanceService';
import { Link, useSearchParams } from 'react-router-dom';
import Button from '@/components/ui/Button';
import LetterHead from '@/components/encaps/print/LetterHead';
import dayjs from 'dayjs';

const columns = [
  'ID',
  'Sector',
  'Date',
  'T Present',
  'T Meals',
  'W Type',
  'Pay Status',
  'Status',
];

const PrintContractualWorkerAttendance = () => {
  const [list, setList] = useState([]);

  // This gets the params from URL
  const [searchParams] = useSearchParams();

  async function getAll(sp = null) {
    try {
      // Declare variables like this
      let filterSector, filterWorkerType, filterStatus, start, end;
      // if sp exists then take the values conditionally
      if (sp) {
        filterSector = sp.get('filterSector');
        filterWorkerType = sp.get('filterWorkerType');
        filterStatus = sp.get('filterStatus');
        start = sp.get('start');
        end = sp.get('end');
      }
      const data = await new WorkerAttendanceService().getAll(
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

  const totalPresent = list.reduce(
    (sum, item) => sum + Number(item?.totalPresent || 0),
    0
  );

  // const totalMeals = list.reduce(
  //   (sum, item) => sum + Number(item?.totalMeals || 0),
  //   0
  // );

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
        <Link to='/worker-attendances'>
          <Button
            text={'Go Back'}
            icon={'heroicons:arrow-left'}
            className='bg-primary-600 btn-sm'
            textColor='text-black'
          />
        </Link>
      </div>
      <div className='mt-3 mb-2'>
        <span className='font-semibold'>Total Present: </span>
        <span>{totalPresent}</span>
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
          {list.map((cwra, i) => (
            <tr key={i}>
              <Td>{cwra.id}</Td>
              <Td>{cwra.sector?.name}</Td>
              <Td>{dayjs(cwra.cwDate).format('MMM D, YYYY')}</Td>
              <Td>{cwra.totalPresent}</Td>
              <Td>{cwra.totalMeals}</Td>
              <Td>{cwra.workerType}</Td>
              <Td>{cwra.paymentStatus}</Td>
              <Td>{cwra.status}</Td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default PrintContractualWorkerAttendance;
