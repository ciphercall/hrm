import React, { lazy, Suspense, useState } from "react";
import dayjs from "dayjs";
const Datepicker = lazy(() => import("react-tailwindcss-datepicker"));
const HomeBredCurbs = ({ title, rightSlot = null, showDateFilters = true }) => {
  const [value, setValue] = useState({
    startDate: new Date(),
    endDate: new Date().setMonth(11),
  });

  const handleValueChange = (newValue) => {
    setValue(newValue);
  };
  return (
    <div className="flex justify-between flex-wrap items-center mb-6">
      <h4 className="font-medium lg:text-2xl text-xl capitalize text-slate-900 inline-block ltr:pr-4 rtl:pl-4">
        {title}
      </h4>
      <div className="flex sm:space-x-4 space-x-2 sm:justify-end items-center rtl:space-x-reverse">
        {rightSlot ? (
          rightSlot
        ) : showDateFilters ? (
          <Suspense fallback={<div className="h-10 w-48" />}>
            <div className="date-range-custom relative">
              <Datepicker
                value={value}
                inputClassName="input-class"
                containerClassName="container-class"
                onChange={handleValueChange}
              />
            </div>
            <div className="date-range-custom2 relative">
              <Datepicker
                value={value}
                asSingle={true}
                inputClassName="input-class"
                containerClassName="container-class"
                onChange={handleValueChange}
              />
            </div>
          </Suspense>
        ) : null}
      </div>
    </div>
  );
};

export default HomeBredCurbs;
