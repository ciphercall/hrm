import { useState, useEffect } from 'react';
import dayjs from 'dayjs';
import Flatpickr from 'react-flatpickr';
import ReactSelect from 'react-select';
import Button from '@/components/ui/Button';
import { toast } from 'react-toastify';
import Th from '@/components/ui/table/Th';
import Td from '@/components/ui/table/Td';
import SectorService from '@/services/SectorService';
import { Link } from 'react-router-dom';

// Redux
import { handleSidebarCollapsed } from '@/store/layout';
import { useDispatch } from 'react-redux';
import MealService from '@/services/MealService';

const columns = [
  'Guest Id',
  'Guest Name',
  'Guest Type',
  'Breakfast',
  'Lunch',
  'Dinner',
  'Total Guest Meal',
  'Note',
];

const GuestMealSummery = () => {
  const [viewList, setViewList] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [sector, setSector] = useState(null);
  const [startDate, setStart] = useState(null);
  const [endDate, setEnd] = useState(dayjs());
  const [loading, setLoading] = useState(false);

  const dispatch = useDispatch();

  async function init() {
    try {
      const secData = await new SectorService().getSecList();
      const secs = secData?.map((sec) => ({
        label: `${sec?.name} (${!!Number(sec?.isFarm) ? 'Farm' : 'Not Farm'})`,
        value: sec?.id,
      }));
      setSectors(secs);
    } catch (err) {
      console.log(err);
    }
  }

  async function getData(selectedSectorId, selectedStartDate, selectedEndDate) {
    setLoading(true);
    try {
      const formattedStartDate = dayjs(selectedStartDate).format('YYYY-MM-DD');
      const formattedEndDate = dayjs(selectedEndDate).format('YYYY-MM-DD');

      const payload = {
        sectorId: selectedSectorId,
        start_date: formattedStartDate,
        end_date: formattedEndDate,
      };

      console.log('Payload sent:', payload);
      const data = await new MealService().GetGuestMealSummery(payload);

      console.log('API Response:', data);

      if (data.success && data.data?.guestMeals) {
        setViewList(data.data.guestMeals);
      } else if (data.success && !Object.keys(data.data.guestMeals).length) {
        toast.info('No guest meals found for the selected criteria.');
        setViewList({});
      } else {
        throw new Error('Data retrieval failed');
      }
    } catch (err) {
      toast.error('Error getting data!');
      console.log('Error details:', err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    init();
    dispatch(handleSidebarCollapsed(true));

    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, []);

  const totalMeals = Object.values(viewList).reduce((total, mealsForDate) => {
    const dailyTotal = mealsForDate.reduce((sum, meal) => {
      return (
        sum + (meal.breakfast || 0) + (meal.lunch || 0) + (meal.dinner || 0)
      );
    }, 0);
    return total + dailyTotal;
  }, 0);

  return (
    <div>
      <h3>Guest Meal View</h3>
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
        <div>
          <label className='form-label'>Start date</label>
          <Flatpickr
            value={startDate}
            className='form-control py-2'
            onChange={(date) => setStart(date)}
          />
        </div>
        <div>
          <label className='form-label'>End date</label>
          <Flatpickr
            value={endDate}
            className='form-control py-2'
            onChange={(date) => setEnd(date)}
          />
        </div>
        <div className='flex items-end'>
          <Button
            className='btn btn-primary btn-sm'
            isLoading={loading}
            onClick={() => getData(sector?.value, startDate, endDate)}
          >
            Load Data
          </Button>
        </div>
      </div>
      <div className='flex justify-end my-2'>
        <Link
          to={`/_print/guest-meal-view-print?selectedSectorId=${
            sector?.value
          }&startDate=${
            startDate ? dayjs(startDate).format('YYYY-MM-DD') : ''
          }&endDate=${endDate ? dayjs(endDate).format('YYYY-MM-DD') : ''}`}
        >
          <Button
            text={'Print Guest Meal View'}
            icon={'heroicons:printer'}
            className='bg-success-600 btn-sm'
            textColor='text-black'
          />
        </Link>
      </div>

      {Object.keys(viewList).length > 0 ? (
        <div>
          {Object.entries(viewList).map(([date, meals], dateIndex) => (
            <div key={dateIndex}>
              <h6 className='my-4'>Date: {dayjs(date).format('DD/MM/YYYY')}</h6>
              <table className='w-full mb-4'>
                <thead>
                  <tr>
                    {columns.map((col, i) => (
                      <Th key={i}>{col}</Th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {meals.map((meal, mealIndex) => (
                    <tr key={mealIndex}>
                      <Td>{meal.guestId}</Td>
                      <Td>{meal.guestName}</Td>
                      <Td>{meal.guestType}</Td>
                      <Td>{meal.breakfast}</Td>
                      <Td>{meal.lunch}</Td>
                      <Td>{meal.dinner}</Td>
                      <Td>{meal.breakfast + meal.lunch + meal.dinner}</Td>
                      <Td>{meal.note}</Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      ) : (
        <div className='text-center my-4'>
          {/* <h4>No Guest Meal Data Available</h4>
          <p>
            Please adjust your filters or check back later. If you believe this
            is an error, contact support.
          </p> */}
        </div>
      )}
    </div>
  );
};

export default GuestMealSummery;
