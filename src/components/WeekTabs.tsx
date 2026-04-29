import React, { useState } from 'react';
import { Event, timeUtils } from '../types';

interface WeekTabsProps {
  currentDate: string;
  onDateChange: (date: string) => void;
}

export const WeekTabs: React.FC<WeekTabsProps> = ({ currentDate, onDateChange }) => {
  const [selectedWeekStart, setSelectedWeekStart] = useState(() => {
    const date = timeUtils.fromDateString(currentDate);
    return timeUtils.getWeekStart(date);
  });

  const weekDates = timeUtils.getWeekDates(selectedWeekStart);
  const today = new Date();
  const todayString = timeUtils.getDateString(today);

  const handlePrevWeek = () => {
    const prevWeek = new Date(selectedWeekStart);
    prevWeek.setDate(prevWeek.getDate() - 7);
    setSelectedWeekStart(prevWeek);
  };

  const handleNextWeek = () => {
    const nextWeek = new Date(selectedWeekStart);
    nextWeek.setDate(nextWeek.getDate() + 7);
    setSelectedWeekStart(nextWeek);
  };

  const isToday = (date: Date) => {
    return timeUtils.getDateString(date) === todayString;
  };

  const isSelected = (date: Date) => {
    return timeUtils.getDateString(date) === currentDate;
  };

  return (
    <div className="bg-white rounded-lg shadow-sm p-4 mb-4">
      {/* 周导航 */}
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={handlePrevWeek}
          className="p-2 hover:bg-gray-100 rounded-full transition-colors"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        
        <div className="text-lg font-semibold">
          {timeUtils.formatDate(weekDates[0])} - {timeUtils.formatDate(weekDates[6])}
        </div>
        
        <button
          onClick={handleNextWeek}
          className="p-2 hover:bg-gray-100 rounded-full transition-colors"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      {/* 日期标签 */}
      <div className="grid grid-cols-7 gap-2">
        {weekDates.map((date, index) => {
          const dateString = timeUtils.getDateString(date);
          const selected = isSelected(date);
          const today = isToday(date);
          
          return (
            <button
              key={index}
              onClick={() => onDateChange(dateString)}
              className={`p-3 rounded-lg text-center transition-all ${
                selected
                  ? 'bg-blue-500 text-white shadow-md'
                  : today
                  ? 'bg-green-100 text-green-700 hover:bg-green-200'
                  : 'hover:bg-gray-100'
              }`}
            >
              <div className="text-sm font-medium">
                {timeUtils.formatWeekday(date)}
              </div>
              <div className={`text-lg font-bold ${selected ? 'text-white' : today ? 'text-green-700' : 'text-gray-900'}`}>
                {date.getDate()}
              </div>
              <div className={`text-xs ${selected ? 'text-blue-100' : today ? 'text-green-600' : 'text-gray-500'}`}>
                {date.getMonth() + 1}月
              </div>
            </button>
          );
        })}
      </div>

      {/* 快速跳转到今天 */}
      {currentDate !== todayString && (
        <div className="mt-3 text-center">
          <button
            onClick={() => {
              onDateChange(todayString);
              setSelectedWeekStart(timeUtils.getWeekStart(today));
            }}
            className="text-sm text-blue-500 hover:text-blue-600 hover:underline"
          >
            回到今天
          </button>
        </div>
      )}
    </div>
  );
};