import React, { useState, useEffect } from 'react';
import { theme } from '../theme';

interface SimpleWeekTabsProps {
  currentDate: Date;
  onDateChange: (date: Date) => void;
}

const getMondayOfWeek = (date: Date): Date => {
  const d = new Date(date);
  const dayOfWeek = d.getDay();
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  d.setDate(d.getDate() + mondayOffset);
  d.setHours(0, 0, 0, 0);
  return d;
};

const getWeekDatesFromMonday = (monday: Date): Date[] => {
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    return date;
  });
};

export const SimpleWeekTabs: React.FC<SimpleWeekTabsProps> = ({
  currentDate,
  onDateChange
}) => {
  const days = ['一', '二', '三', '四', '五', '六', '日'];

  // 用独立的 weekBase（当前展示周的周一）管理周视图，避免点击日期导致周范围漂移
  const [weekBase, setWeekBase] = useState<Date>(() => getMondayOfWeek(currentDate));

  // 仅当 currentDate 跳到了当前 weekBase 所在周之外时，才同步更新 weekBase
  useEffect(() => {
    const weekDates = getWeekDatesFromMonday(weekBase);
    const inCurrentWeek = weekDates.some(d => d.toDateString() === currentDate.toDateString());
    if (!inCurrentWeek) {
      setWeekBase(getMondayOfWeek(currentDate));
    }
  }, [currentDate]); // eslint-disable-line react-hooks/exhaustive-deps

  const weekDates = getWeekDatesFromMonday(weekBase);
  const today = new Date();

  // 切换到上一周
  const goToPreviousWeek = () => {
    const monday = new Date(weekBase);
    monday.setDate(monday.getDate() - 7);
    setWeekBase(monday);
  };

  // 切换到下一周
  const goToNextWeek = () => {
    const monday = new Date(weekBase);
    monday.setDate(monday.getDate() + 7);
    setWeekBase(monday);
  };

  // 是否是今天所在的周
  const isThisWeek = weekDates.some(d => d.toDateString() === today.toDateString());

  // 获取周范围显示文本
  const getWeekRange = () => {
    const firstDay = weekDates[0];
    const lastDay = weekDates[6];
    const formatDate = (date: Date) => `${date.getMonth() + 1}月${date.getDate()}日`;
    
    if (firstDay.getMonth() === lastDay.getMonth()) {
      return `${firstDay.getMonth() + 1}月${firstDay.getDate()}-${lastDay.getDate()}日`;
    } else {
      return `${formatDate(firstDay)} - ${formatDate(lastDay)}`;
    }
  };

  return (
    <div 
      className="px-4 py-3 relative"
      style={{ 
        backgroundColor: theme.colors.surface,
        borderBottom: `1px solid ${theme.colors.primary}10`
      }}
    >
      {/* 背景装饰 */}
      <div 
        className="absolute inset-0 opacity-3"
        style={{
          background: `radial-gradient(circle at 50% 50%, ${theme.colors.primary}10, transparent 70%)`
        }}
      />
      
      {/* 周范围标题 */}
      <div className="flex items-center justify-center mb-3 relative">
        {/* 左箭头 */}
        <button
          onClick={goToPreviousWeek}
          className="p-2 rounded-full transition-all duration-200 hover:scale-110 active:scale-95"
          style={{
            backgroundColor: theme.colors.primary + '20',
            color: theme.colors.primary
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="15,18 9,12 15,6"></polyline>
          </svg>
        </button>
        
        {/* 周范围显示 — 非本周时可点击回今天 */}
        <button
          onClick={() => !isThisWeek && onDateChange(new Date())}
          className="mx-3 px-4 py-1 rounded-full text-sm font-medium transition-all duration-200"
          style={{
            backgroundColor: isThisWeek ? theme.colors.primary + '10' : theme.colors.primary,
            color: isThisWeek ? theme.colors.onSurface : 'white',
            cursor: isThisWeek ? 'default' : 'pointer',
            transform: 'scale(1)',
            boxShadow: isThisWeek ? 'none' : theme.shadows.button
          }}
          title={isThisWeek ? '' : '点击回到今天'}
        >
          {isThisWeek ? getWeekRange() : `↩ 回今天`}
        </button>
        
        {/* 右箭头 */}
        <button
          onClick={goToNextWeek}
          className="p-2 rounded-full transition-all duration-200 hover:scale-110 active:scale-95"
          style={{
            backgroundColor: theme.colors.primary + '20',
            color: theme.colors.primary
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="9,18 15,12 9,6"></polyline>
          </svg>
        </button>
      </div>
      
      <div className="flex space-x-2 relative">
        {weekDates.map((date, index) => {
          const isSelected = date.toDateString() === currentDate.toDateString();
          const isToday = date.toDateString() === today.toDateString();
          
          return (
            <button
              key={index}
              onClick={() => onDateChange(date)}
              className="flex-1 text-center py-3 px-2 rounded-xl text-sm font-medium transition-all duration-200 hover:scale-105 active:scale-95 relative overflow-hidden"
              style={{
                backgroundColor: isSelected 
                  ? theme.colors.primary
                  : isToday 
                    ? theme.colors.primary + '20'
                    : theme.colors.surface,
                color: isSelected 
                  ? 'white'
                  : isToday 
                    ? theme.colors.primary
                    : theme.colors.onSurface,
                borderRadius: theme.radius.small,
                boxShadow: isSelected 
                  ? theme.shadows.medium
                  : isToday 
                    ? theme.shadows.light 
                    : 'none',
                border: isToday && !isSelected 
                  ? `2px solid ${theme.colors.primary}40`
                  : '2px solid transparent'
              }}
            >
              {/* 今天的特殊指示器 */}
              {isToday && (
                <div 
                  className="absolute top-1 right-1 w-2 h-2 rounded-full animate-pulse"
                  style={{
                    backgroundColor: isSelected ? 'white' : theme.colors.accent,
                    boxShadow: `0 0 6px ${isSelected ? 'white' : theme.colors.accent}`
                  }}
                />
              )}
              
              <div 
                className="text-xs opacity-75 leading-tight"
                style={{ fontWeight: '500' }}
              >
                {days[index]}
              </div>
              <div className="font-bold text-lg leading-tight">
                {date.getDate()}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
