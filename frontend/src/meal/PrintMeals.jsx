import { useState, useMemo, useEffect } from 'react';
import Card from '@/components/ui/Card';
import Th from '@/components/ui/print-table/Th';
import Td from '@/components/ui/print-table/Td';

// Services
import { Link, useSearchParams } from 'react-router-dom';
import Button from '@/components/ui/Button';
import MealService from '@/services/MealService';
import LetterHead from '@/components/encaps/print/LetterHead';
import dayjs from 'dayjs';

const COLUMNS = [
  'SN',
  'ID',
  'Meal Id',
  'Sector',
  'Meal Date',
  'E Breakfast',
  'E Lunch',
  'E Dinner',
  'E Total',
  'G Breakfast',
  'G Lunch',
  'G Dinner',
  'G Total',
  'O Total',
  'Total',
  'Status',
];

const PrintMeals = () => {
  // meal list
  const [meals, setMeals] = useState([]);

  const columns = useMemo(() => COLUMNS, []);

  // This gets the params from URL
  const [searchParams] = useSearchParams();

  async function getAll(sp = null) {
    try {
      // Declare variables like this
      let filterMealId, filterSector, filterStatus, start, end;
      // if sp exists then take the values conditionally
      if (sp) {
        filterMealId = sp.get('filterMealId');
        filterSector = sp.get('filterSector');
        filterStatus = sp.get('filterStatus');
        start = sp.get('start');
        end = sp.get('end');
      }
      const data = await new MealService().getAll(
        filterMealId,
        filterSector,
        filterStatus,
        start,
        end
      );
      setMeals(data);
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

  const data = useMemo(
    () =>
      meals?.map((meal) => ({
        ...meal,
        date: dayjs(meal?.mDate).format('MMMM D, YYYY'),
        empTotal:
          parseInt(meal?.bTotal) +
          parseInt(meal?.lTotal) +
          parseInt(meal?.dTotal),
        guestBTotal: meal?.guestBTotal,
        guestLTotal: meal?.guestLTotal,
        guestDTotal: meal?.guestDTotal,
        guestTotal:
          parseInt(meal?.guestBTotal) +
            parseInt(meal?.guestLTotal) +
            parseInt(meal?.guestDTotal) || 0,
        total:
          parseInt(meal?.bTotal) +
          parseInt(meal?.lTotal) +
          parseInt(meal?.dTotal) +
          (parseInt(meal?.guestBTotal) +
            parseInt(meal?.guestLTotal) +
            parseInt(meal?.guestDTotal) || 0) +
          parseInt(meal?.otherMealsCount),
      })),
    [meals]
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
        <Link to='/meals'>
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
          {data.map((meal, i) => (
            <tr key={i}>
              <Td className=''>{i + 1}</Td>
              <Td>{meal.id}</Td>
              <Td>{meal.mealId}</Td>
              <Td>{meal.sector?.name}</Td>
              <Td>{meal.mDate}</Td>
              <Td>{meal.bTotal}</Td>
              <Td>{meal.lTotal}</Td>
              <Td>{meal.dTotal}</Td>
              <Td>{meal.empTotal}</Td>
              <Td>{meal.guestBTotal}</Td>
              <Td>{meal.guestLTotal}</Td>
              <Td>{meal.guestDTotal}</Td>
              <Td>{meal.guestTotal}</Td>
              <Td>{meal.otherMealsCount}</Td>
              <Td>{meal.total}</Td>
              <Td>{meal.status}</Td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
export default PrintMeals;
