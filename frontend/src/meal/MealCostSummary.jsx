import React, { useEffect, useState } from 'react';
import MealService from '@/services/MealService';
import MealCostSummaryTable from './MealCostSummaryTable';
import ReactSelect from 'react-select';
import Select from '@/components/ui/Select';
import Button from '@/components/ui/Button';
import SectorService from '@/services/SectorService';
import { Link } from 'react-router-dom';
import { handleSidebarCollapsed } from '@/store/layout';
import { useDispatch } from 'react-redux';

const MealCostSummary = () => {
  const [headers, setHeaders] = useState([]);
  const [summary, setSummary] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [sector, setSector] = useState(null);
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');
  const [loading, setLoading] = useState(false);
  const dispatch = useDispatch();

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

  // Function to fetch sector meal summary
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

  // Fetch sector options
  async function getSupplements() {
    try {
      const secOps = await new SectorService().options();
      setSectors(secOps);
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
    getSupplements();
    dispatch(handleSidebarCollapsed(true));

    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, []);

  return (
    <div>
      <h4>Meal Cost Summary</h4>

      <div className='grid grid-cols-1 md:grid-cols-3 gap-2 rounded-xl p-4 shadow-neutral-400 my-4 border-[1px] border-primary-500'>
        <div>
          <label>Select Sector</label>
          <ReactSelect
            className='react-select my-2'
            classNamePrefix='select'
            value={sector}
            options={sectors}
            onChange={setSector}
          />
        </div>

        <Select
          options={[
            { label: 'January', value: '01' },
            { label: 'February', value: '02' },
            { label: 'March', value: '03' },
            { label: 'April', value: '04' },
            { label: 'May', value: '05' },
            { label: 'June', value: '06' },
            { label: 'July', value: '07' },
            { label: 'August', value: '08' },
            { label: 'September', value: '09' },
            { label: 'October', value: '10' },
            { label: 'November', value: '11' },
            { label: 'December', value: '12' },
          ]}
          label='Select Month'
          placeholder='Month'
          value={month}
          onChange={(e) => setMonth(e.target.value)}
        />

        <Select
          options={[
            { label: '2024', value: '2024' },
            { label: '2025', value: '2025' },
            { label: '2026', value: '2026' },
            { label: '2027', value: '2027' },
            { label: '2028', value: '2028' },
          ]}
          label='Select Year'
          placeholder='Year'
          value={year}
          onChange={(e) => setYear(e.target.value)}
        />

        <div className='flex items-end'>
          <Button
            className='btn btn-primary btn-sm'
            disabled={!sector || !year || !month}
            isLoading={loading}
            onClick={() => getAll(year, month, sector?.value)}
          >
            Load Summary
          </Button>
        </div>
      </div>

      <div className='flex justify-end my-2 gap-4'>
        <Link
          to={`/_print/meal-cost-sum-print?sectorId=${sector?.value}&month=${month}&year=${year}`}
        >
          <Button
            text={'Print Meal Cost Summary'}
            icon={'heroicons:printer'}
            className='bg-success-600 btn-sm'
            textColor='text-black'
          />
        </Link>
      </div>

      <MealCostSummaryTable headers={headers} list={summary} avgCost={averageCost} />

    </div>
  );
};

export default MealCostSummary;
