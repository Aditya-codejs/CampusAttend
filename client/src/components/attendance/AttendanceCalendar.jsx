import React, { useState } from 'react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday } from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const statusColors = {
  present: 'bg-green-500',
  absent: 'bg-red-500',
  late: 'bg-yellow-500',
  on_leave: 'bg-blue-500',
};

const AttendanceCalendar = ({ records = [] }) => {
  const [currentDate, setCurrentDate] = useState(new Date());

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const getStatusForDay = (day) => {
    const rec = records.find((r) => isSameDay(new Date(r.date), day));
    return rec ? rec.status : null;
  };

  const prevMonth = () => setCurrentDate(d => new Date(d.getFullYear(), d.getMonth() - 1));
  const nextMonth = () => setCurrentDate(d => new Date(d.getFullYear(), d.getMonth() + 1));

  const startDayOfWeek = monthStart.getDay();

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <div className="flex items-center justify-between mb-4">
        <button onClick={prevMonth} className="p-1 hover:bg-gray-100 rounded-lg transition-colors">
          <ChevronLeft className="h-5 w-5" />
        </button>
        <h3 className="font-semibold text-gray-800">{format(currentDate, 'MMMM yyyy')}</h3>
        <button onClick={nextMonth} className="p-1 hover:bg-gray-100 rounded-lg transition-colors">
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 mb-2">
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
          <div key={d} className="text-center text-xs font-medium text-gray-500 py-1">{d}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: startDayOfWeek }).map((_, i) => <div key={`empty-${i}`} />)}
        {days.map((day) => {
          const status = getStatusForDay(day);
          const statusClass = status ? statusColors[status] : '';
          return (
            <div
              key={day.toString()}
              className={`relative flex items-center justify-center h-9 rounded-lg text-sm font-medium transition-all
                ${isToday(day) ? 'ring-2 ring-indigo-500 ring-offset-1' : ''}
                ${status ? `${statusClass} text-white` : 'text-gray-700 hover:bg-gray-100'}
              `}
            >
              {format(day, 'd')}
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-3 mt-4 pt-4 border-t border-gray-100">
        {Object.entries(statusColors).map(([status, color]) => (
          <div key={status} className="flex items-center gap-1.5">
            <div className={`h-3 w-3 rounded-full ${color}`} />
            <span className="text-xs text-gray-600 capitalize">{status.replace('_', ' ')}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AttendanceCalendar;
