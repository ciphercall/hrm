import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import Card from '@/components/ui/Card';
import Th from '@/components/ui/print-table/Th';
import Td from '@/components/ui/print-table/Td';
import SectorService from '@/services/SectorService';
import Button from '@/components/ui/Button';
import LetterHead from '@/components/encaps/print/LetterHead';
import dayjs from 'dayjs';
import MealCostSummaryTable from './MealCostSummaryTable';
import MealService from '@/services/MealService';
import { handleSidebarCollapsed } from '@/store/layout';
import Signature from '@/components/ui/Signature';

const PrintMealCostSummary = () => {
  const [headers, setHeaders] = useState([]);
  const [summary, setSummary] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [sector, setSector] = useState(null);
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);
  const dispatch = useDispatch();
  const [sectorName, setSectorName] = useState('');

  const [averageCost, setAverageCost] = useState(0);

  const transformSummaryToArray = (data) => {
    // Extract the day part of the date (assuming the key is in 'YYYY-MM-DD' format)
    const headers = [
      ...Object.keys(data[Object.keys(data)[0]].counts).map((date) =>
        new Date(date).getDate().toString()
      ),
      'T.M',
      'T.A',
      'O.S', // Add the additional headers
    ];

    const list = Object.keys(data).map((key) => {
      const employee = data[key];
      const totalMeals = employee.totalMeals;
      const avgCost = employee.avgCost || 0; // Default to 0 if avgCost is not defined

      return {
        name: employee.empName,
        outsider: employee.outsider,
        history: headers.map((header) => {
          if (header === 'T.M') {
            return totalMeals; // Return Total Meals
          } else if (header === 'T.A') {
            return Math.round(totalMeals * avgCost) + '/-'; // Calculate, round, and concatenate with '/-'
          } else if (header === 'O.S') {
            const otherSectorMeals = employee.otherSectorMeals?.totalMeals || 0;
            const sectorMealsBreakdown =
              employee.otherSectorMeals?.sectorMeals || {};
            const sectorMealsText = Object.entries(sectorMealsBreakdown)
              .map(([sector, count]) => `${sector}: ${count}`)
              .join(', ');
            return `${otherSectorMeals}`;
          } else {
            // Match the correct date in 'counts'
            const fullDate = Object.keys(employee.counts).find((dateKey) => {
              return new Date(dateKey).getDate().toString() === header;
            });
            return employee.counts[fullDate] || 0;
          }
        }),
      };
    });

    return { headers, list };
  };

  async function getAll(y, m, secId) {
    setLoading(true);
    try {
      const month = `${y}-${m}`;
      const svc = new MealService();
      const data = await svc.sectorMealCostSummary(month, secId);

      // Transform the data to the required structure
      const { headers, list } = transformSummaryToArray(data, month);

      const employeeId = Object.keys(data)[0];
      const employee = data[employeeId];
      const avgCost = employee.avgCost || 0;
      setHeaders(headers);
      setSummary(list);
      setAverageCost(avgCost);
      // console.log({ headers, list });
      setHeaders(headers);
      setSummary(list);
    } catch (err) {
      console.log(err);
    }
    setLoading(false);
  }

  async function init(sp) {
    try {
      const secList = await new SectorService().options();
      setSectors(secList);

      const month = sp.get('month');
      const sectorId = sp.get('sectorId');
      const year = sp.get('year');

      if (month && sectorId && year) {
        setMonth(month);
        setYear(year);
        await getAll(year, month, sectorId);

        try {
          const sectorService = new SectorService();
          const sectorDetails = await sectorService.getOne(sectorId);
          setSectorName(sectorDetails?.name || '');
        } catch (err) {
          console.error('Failed to fetch sector details:', err);
        }
      }
    } catch (err) {
      console.log(err);
    }
  }

  function print() {
    window.print();
  }

  useEffect(() => {
    dispatch(handleSidebarCollapsed(true));
    init(searchParams);
    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, [searchParams, dispatch]);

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
        <Link to='/meal-cost-summary'>
          <Button
            text={'Go Back'}
            icon={'heroicons:arrow-left'}
            className='bg-primary-600 btn-sm'
            textColor='text-black'
          />
        </Link>
      </div>
      <br />
      <h4>
        Meals cost for {dayjs(`${year}-${month}-01`).format('MMMM, YYYY')}{' '}
        {sectorName}
      </h4>
      <MealCostSummaryTable headers={headers} list={summary} avgCost={averageCost} />


      <div className='grid grid-cols-3 gap-6'>
        <div>
          <Signature name='Prepared By' />
        </div>
        <div>
          <Signature name='Authorized By' />
        </div>
        <div>
          <Signature name='Approved By' />
        </div>
      </div>
    </div>
  );
};

export default PrintMealCostSummary;
