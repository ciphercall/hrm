import React, { useEffect, useState, Fragment } from 'react';
import { Link, useParams } from 'react-router-dom';
import Icon from '@/components/ui/Icon';
import Card from '@/components/ui/Card';
import BasicArea from '../chart/appex-chart/BasicArea';
import Button from '../../components/ui/Button';
import dayjs from 'dayjs';
import KeyValuePair from '@/components/ui/KeyValuePair';
import MealService from '@/services/MealService';
import { Tab } from '@headlessui/react';
import LetterHead from '@/components/encaps/print/LetterHead';

const buttons = [
  { title: 'Employee Meal' },
  { title: 'Guest Meal' },
  { title: 'Other Meals' },
];

const PrintMealDetails = () => {
  const params = useParams();
  const { id } = params;

  function print() {
    window.print();
  }
  const [details, setDetails] = useState(null);

  async function getOne(id) {
    try {
      const data = await new MealService().getOne(id);
      setDetails(data);
    } catch (err) {
      console.log(err);
    }
  }

  function sum(a, b, c) {
    return parseInt(a) + parseInt(b) + parseInt(c);
  }

  useEffect(() => {
    getOne(id);
  }, []);

  return (
    <>
      <div className='text-left'>
        <LetterHead />
        <div className='flex print:hidden gap-4'>
          <Button
            onClick={() => print()}
            text={'Print'}
            icon={'heroicons:printer'}
            className='bg-success-600 btn-sm'
            textColor='text-black'
          />
          <Link to={`/view-meal/${id}`}>
            <Button
              text='Back'
              icon='heroicons:arrow-left'
              className='btn-sm bg-primary-600'
              textColor='text-black'
            />
          </Link>
        </div>
        <br />
        <h4 className='my-2'>Meal Details</h4>
        <div className='my-4 grid md:grid-cols-2 grid-cols-1'>
          <div>
            <KeyValuePair
              name={'Date'}
              value={dayjs(details?.date).format('MMMM D, YYYY')}
            />
            <KeyValuePair
              name={'Status'}
              value={details?.status?.toUpperCase()}
            />
            <KeyValuePair
              name={'Sector'}
              value={details?.sector?.name || details?.sectorId}
            />
          </div>
          <div>
            <KeyValuePair name='Employee Breakfast' value={details?.bTotal} />
            <KeyValuePair name='Employee Lunch' value={details?.lTotal} />
            <KeyValuePair name='Employee Dinner' value={details?.dTotal} />
            <KeyValuePair name='Guest Breakfast' value={details?.guestBTotal} />
            <KeyValuePair name='Guest Lunch' value={details?.guestLTotal} />
            <KeyValuePair name='Guest Dinner' value={details?.guestDTotal} />

            <hr />
            <KeyValuePair
              name='Employee Total'
              value={sum(details?.bTotal, details?.lTotal, details?.dTotal)}
            />
            <KeyValuePair
              name='Guest Total'
              value={sum(
                details?.guestBTotal,
                details?.guestLTotal,
                details?.guestDTotal
              )}
            />
          </div>
        </div>

        <div className='my-2'>
          <Tab.Group>
            <Tab.List className='lg:space-x-8 md:space-x-4 space-x-0 rtl:space-x-reverse'>
              {buttons.map((item, i) => (
                <Tab as={Fragment} key={i}>
                  {({ selected }) => (
                    <button
                      className={` text-sm font-medium mb-7 capitalize ring-0 foucs:ring-0 focus:outline-none px-2
              transition duration-150 before:transition-all before:duration-150 relative 
              before:absolute before:left-1/2 before:bottom-[-6px] before:h-[1.5px] before:bg-primary-500 
              before:-translate-x-1/2 
              
              ${
                selected
                  ? 'text-primary-500 before:w-full'
                  : 'text-slate-500 before:w-0 dark:text-slate-300'
              }
              `}
                    >
                      {item.title}
                    </button>
                  )}
                </Tab>
              ))}
            </Tab.List>
            <Tab.Panels>
              <Tab.Panel>
                <div>
                  <div className='grid lg:grid-cols-7 md:grid-cols-3 sm:grid-cols-2 bg-primary-500 text-white p-4 rounded-md gap-4'>
                    <div className=''>SN</div>
                    <div className=''>Employee ID</div>
                    <div className=''>Name</div>
                    <div className=''>Breakfast</div>
                    <div className=''>Lunch</div>
                    <div className=''>Dinner</div>
                    <div className=''>Note</div>
                  </div>

                  {details?.mealDetails?.map((mdt, i) => (
                    <div
                      key={i}
                      className='grid lg:grid-cols-7 md:grid-cols-3 sm:grid-cols-2 p-4 gap-4'
                    >
                      <div>{i + 1}</div>
                      <div>{mdt?.empId}</div>
                      <div>{mdt?.empName}</div>
                      <div>{mdt?.breakfast}</div>
                      <div>{mdt?.lunch}</div>
                      <div>{mdt?.dinner}</div>
                      <div>{mdt?.note}</div>
                    </div>
                  ))}
                </div>
              </Tab.Panel>
              <Tab.Panel>
                <div>
                  <div className='grid lg:grid-cols-8 md:grid-cols-3 sm:grid-cols-2 bg-primary-500 text-white p-4 rounded-md gap-4'>
                    <div className=''>SN</div>
                    <div className=''>Guest ID</div>
                    <div className=''>Name</div>
                    <div className=''>Guest Type</div>
                    <div className=''>Breakfast</div>
                    <div className=''>Lunch</div>
                    <div className=''>Dinner</div>
                    <div className=''>Note</div>
                  </div>

                  {details?.guestMealDetails?.map((gst, i) => (
                    <div
                      key={i}
                      className='grid lg:grid-cols-7 md:grid-cols-3 sm:grid-cols-2 p-4 gap-4'
                    >
                      <div>{i + 1}</div>
                      <div>{gst?.guestId}</div>
                      <div>{gst?.guestName}</div>
                      <div>{gst?.guestType}</div>
                      <div>{gst?.breakfast}</div>
                      <div>{gst?.lunch}</div>
                      <div>{gst?.dinner}</div>
                      <div>{gst?.note}</div>
                    </div>
                  ))}
                </div>
              </Tab.Panel>
              <Tab.Panel>
                <div>
                  <div className='grid lg:grid-cols-7 md:grid-cols-3 sm:grid-cols-2 bg-primary-500 text-white p-4 rounded-md gap-4'>
                    <div className=''>SN</div>
                    <div className=''>Name</div>
                    <div className=''>Phone Number</div>
                    <div className=''>Breakfast</div>
                    <div className=''>Lunch</div>
                    <div className=''>Dinner</div>
                    <div className=''>Note</div>
                  </div>

                  {details?.otherMealsDetails?.map((item, i) => (
                    <div
                      key={i}
                      className='grid lg:grid-cols-7 md:grid-cols-3 sm:grid-cols-2 p-4 gap-4'
                    >
                      <div>{i + 1}</div>
                      <div>{item?.name}</div>
                      <div>{item?.phone}</div>
                      <div>{item?.breakfast}</div>
                      <div>{item?.lunch}</div>
                      <div>{item?.dinner}</div>
                      <div>{item?.note}</div>
                    </div>
                  ))}
                </div>
              </Tab.Panel>
            </Tab.Panels>
          </Tab.Group>
        </div>
        <br />
      </div>
    </>
  );
};

export default PrintMealDetails;
