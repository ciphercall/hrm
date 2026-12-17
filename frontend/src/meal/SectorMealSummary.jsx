import React, { useEffect, useState } from 'react';
import MealService from '@/services/MealService';
import SummaryTable from './SummaryTable';
import ReactSelect from 'react-select';
import Select from '@/components/ui/Select';
import Button from '@/components/ui/Button';
import SectorService from '@/services/SectorService';
import { Link } from 'react-router-dom';

// Redux
import { handleSidebarCollapsed } from '@/store/layout';
import { useDispatch } from 'react-redux';

const SectorMealSummary = () => {
  const [headers, setHeaders] = useState([]);

  const [summary, setSummary] = useState([]);

  // options
  const [sectors, setSectors] = useState([]);
  const [sector, setSector] = useState(null);
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');

  // UX
  const [loading, setLoading] = useState(false);

  const dispatch = useDispatch();

  async function getAll(y, m, secId) {
    setLoading(true);
    try {
      const month = `${y}-${m}`;

      const svc = new MealService();
      const data = await svc.sectorMealSummary(month, secId);
      const { headers, list } = svc.transformSummaryToArray(data, month);

      console.log({ headers, list });

      setHeaders(headers);
      setSummary(list);
    } catch (err) {
      console.log(err);
    }
    setLoading(false);
  }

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
      <h4>Sector Meal Summary</h4>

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
            { label: 'December', value: '12' }
          ]}
          label='Select Month'
          placeholder='Month'
          value={month}
          onChange={e => setMonth(e.target.value)}
        />

        <Select
          options={[
            { label: '2024', value: '2024' },
            { label: '2025', value: '2025' },
            { label: '2026', value: '2026' },
            { label: '2027', value: '2027' },
            { label: '2028', value: '2028' }
          ]}
          label='Select Year'
          placeholder='Year'
          value={year}
          onChange={e => setYear(e.target.value)}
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
          to={`/_print/meal-sum-print?sectorId=${sector?.value}&month=${month}&year=${year}`}
        >
          <Button
            text={'Print Meal Summary'}
            icon={'heroicons:printer'}
            className='bg-success-600 btn-sm'
            textColor='text-black'
          />
        </Link>
      </div>
      <SummaryTable headers={headers} list={summary} />
    </div>
  );
};

export default SectorMealSummary;
