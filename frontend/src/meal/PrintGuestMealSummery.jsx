import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import MealService from '@/services/MealService';
import Button from '@/components/ui/Button';
import LetterHead from '@/components/encaps/print/LetterHead';
import Th from '@/components/ui/print-table/Th';
import Td from '@/components/ui/print-table/Td';
import Signature from '@/components/ui/Signature';
import { Link } from 'react-router-dom';
import dayjs from 'dayjs';

const PrintGuestMealSummery = () => {
  const [searchParams] = useSearchParams();
  const [viewList, setViewList] = useState([]);
  const [loading, setLoading] = useState(false);

  const selectedSectorId = searchParams.get('selectedSectorId');
  const selectedStartDate = searchParams.get('startDate');
  const selectedEndDate = searchParams.get('endDate');

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const payload = {
          sectorId: selectedSectorId,
          start_date: selectedStartDate,
          end_date: selectedEndDate,
        };

        const data = await new MealService().GetGuestMealSummery(payload);

        if (data.success && data.data?.guestMeals) {
          const groupedMeals = Object.entries(data.data.guestMeals).reduce(
            (acc, [date, meals]) => {
              acc[date] = meals;
              return acc;
            },
            {}
          );
          setViewList(groupedMeals);
        } else {
          setViewList([]);
        }
      } catch (err) {
        console.log('Error fetching data:', err);
      }
      setLoading(false);
    };

    fetchData();
  }, [searchParams]);

  return (
    <div>
      <LetterHead />
      <div className='flex print:hidden gap-4'>
        <Button
          onClick={() => window.print()}
          text={'Print'}
          icon={'heroicons:printer'}
          className='bg-success-600 btn-sm'
          textColor='text-black'
        />
        <Link to='/guest-meal-view'>
          <Button
            text={'Go Back'}
            icon={'heroicons:arrow-left'}
            className='bg-primary-600 btn-sm'
            textColor='text-black'
          />
        </Link>
      </div>
      <br />
      <h4>Guest Meal Summary</h4>
      <br />
      {loading ? (
        <div>Loading...</div>
      ) : (
        <>
          {Object.keys(viewList).length > 0 ? (
            <div>
              {Object.entries(viewList).map(([date, meals]) => (
                <div key={date}>
                  <h6 className='my-4'>
                    Date: {dayjs(date).format('DD/MM/YYYY')}
                  </h6>
                  <table className='w-full'>
                    <thead>
                      <tr>
                        <Th>Guest Id</Th>
                        <Th>Guest Name</Th>
                        <Th>Guest Type</Th>
                        <Th>Breakfast</Th>
                        <Th>Lunch</Th>
                        <Th>Dinner</Th>
                        <Th>Total Guest Meal</Th>
                        <Th>Note</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {meals.map((meal, index) => (
                        <tr key={index}>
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
            <div></div>
          )}
        </>
      )}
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

export default PrintGuestMealSummery;
