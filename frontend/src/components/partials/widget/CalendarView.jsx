import React, { useState } from "react";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";

const CalendarView = () => {
  const [value, onChange] = useState(new Date());
  return (
    <div className="[&_.react-calendar]:w-full [&_.react-calendar]:rounded-xl [&_.react-calendar]:border-slate-200 [&_.react-calendar]:bg-transparent [&_.react-calendar]:font-sans dark:[&_.react-calendar]:border-slate-700 dark:[&_.react-calendar]:text-slate-200 dark:[&_.react-calendar__tile:enabled:hover]:bg-slate-700 dark:[&_.react-calendar__navigation_button:enabled:hover]:bg-slate-700">
      <Calendar onChange={onChange} value={value} />
    </div>
  );
};

export default CalendarView;
