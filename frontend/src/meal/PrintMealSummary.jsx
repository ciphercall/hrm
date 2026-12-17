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
import SummaryTable from './SummaryTable';
import MealService from '@/services/MealService';
import { handleSidebarCollapsed } from '@/store/layout';
import Signature from '@/components/ui/Signature';

const PrintMealSummary = () => {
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
        <Link to='/sector-meal-summary'>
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
        Meals for {dayjs(`${year}-${month}-01`).format('MMMM, YYYY')}{' '}
        {sectorName}
      </h4>
      <SummaryTable headers={headers} list={summary} />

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

export default PrintMealSummary;
