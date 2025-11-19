import React, { useState } from 'react';
import { ChevronLeftIcon } from './icons/ChevronLeftIcon';
import { ChevronRightIcon } from './icons/ChevronRightIcon';

interface CalendarProps {
    // For single date selection
    selectedDate?: Date;
    onDateChange?: (date: Date) => void;

    // For date range selection
    startDate?: Date | null;
    endDate?: Date | null;
    onDateRangeChange?: (start: Date, end: Date | null) => void;

    // For highlighting specific dates
    highlightedDates?: Set<string>; // YYYY-MM-DD format
}


const Calendar: React.FC<CalendarProps> = ({ 
    selectedDate, 
    onDateChange,
    startDate,
    endDate,
    onDateRangeChange,
    highlightedDates
}) => {
    const [currentMonth, setCurrentMonth] = useState(new Date((selectedDate || startDate || new Date()).getFullYear(), (selectedDate || startDate || new Date()).getMonth(), 1));

    const changeMonth = (amount: number) => {
        setCurrentMonth(prev => {
            const newMonth = new Date(prev);
            newMonth.setMonth(newMonth.getMonth() + amount);
            return newMonth;
        });
    };

    const handleDayClick = (day: Date) => {
        if (onDateChange) {
            onDateChange(day);
        }
        if (onDateRangeChange) {
            if (!startDate || (startDate && endDate)) {
                onDateRangeChange(day, null);
            } else {
                if (day < startDate) {
                    onDateRangeChange(day, null); // Start over if end is before start
                } else {
                    onDateRangeChange(startDate, day);
                }
            }
        }
    };

    const handleMonthSelect = (monthIndex: number) => {
        setCurrentMonth(new Date(currentMonth.getFullYear(), monthIndex, 1));
    };

    const handleYearSelect = (year: number) => {
        setCurrentMonth(new Date(year, currentMonth.getMonth(), 1));
    };

    const renderHeader = () => {
        const years = Array.from({ length: 120 }, (_, i) => new Date().getFullYear() - i);
        const months = Array.from({ length: 12 }, (_, i) => ({
            value: i,
            label: new Date(0, i).toLocaleString('es-ES', { month: 'long' }),
        }));

        return (
            <div className="flex justify-between items-center px-2 py-2">
                <button onClick={() => changeMonth(-1)} className="p-2 rounded-full hover:bg-gray-100">
                    <ChevronLeftIcon className="h-5 w-5 text-gray-600" />
                </button>
                <div className="flex-grow flex justify-center items-center space-x-2">
                    <select
                        value={currentMonth.getMonth()}
                        onChange={(e) => handleMonthSelect(parseInt(e.target.value, 10))}
                        className="bg-gray-50 hover:bg-gray-100 border border-gray-300 text-gray-800 font-semibold text-sm rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-brand-blue-600 cursor-pointer transition-colors"
                    >
                        {months.map(month => (
                            <option key={month.value} value={month.value}>
                                {month.label.charAt(0).toUpperCase() + month.label.slice(1)}
                            </option>
                        ))}
                    </select>
                    <select
                        value={currentMonth.getFullYear()}
                        onChange={(e) => handleYearSelect(parseInt(e.target.value, 10))}
                        className="bg-gray-50 hover:bg-gray-100 border border-gray-300 text-gray-800 font-semibold text-sm rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-brand-blue-600 cursor-pointer transition-colors"
                    >
                        {years.map(year => (
                            <option key={year} value={year}>
                                {year}
                            </option>
                        ))}
                    </select>
                </div>
                <button onClick={() => changeMonth(1)} className="p-2 rounded-full hover:bg-gray-100">
                    <ChevronRightIcon className="h-5 w-5 text-gray-600" />
                </button>
            </div>
        );
    };

    const renderDaysOfWeek = () => {
        const days = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
        return (
            <div className="grid grid-cols-7 text-center text-xs font-medium text-gray-500">
                {days.map((day, index) => <div key={index} className="py-2">{day}</div>)}
            </div>
        );
    };

    const renderCells = () => {
        const monthStart = currentMonth;
        const monthEnd = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 0);
        const calendarStart = new Date(monthStart);
        calendarStart.setDate(calendarStart.getDate() - calendarStart.getDay());

        const rows = [];
        let date = new Date(calendarStart);

        for (let week = 0; week < 6; week++) {
            const days = [];
            for (let i = 0; i < 7; i++) {
                const day = new Date(date);
                const dayString = day.toISOString().split('T')[0];
                
                const isCurrentMonth = day.getMonth() === monthStart.getMonth();
                const isToday = day.toDateString() === new Date().toDateString();
                const isHighlighted = highlightedDates?.has(dayString);

                // Single date selection props
                const isSelected = selectedDate && day.toDateString() === selectedDate.toDateString();

                // Date range selection props
                const isStartDate = startDate && day.toDateString() === startDate.toDateString();
                const isEndDate = endDate && day.toDateString() === endDate.toDateString();
                const isInRange = startDate && endDate && day > startDate && day < endDate;
                
                const baseButtonClasses = "h-9 w-9 text-sm flex items-center justify-center transition-colors relative";
                let dayClasses = `
                    ${!isCurrentMonth ? 'text-gray-300' : 'text-gray-700'}
                    ${isToday && !isSelected && !isStartDate && !isEndDate ? 'font-bold text-brand-blue-600' : ''}
                `;
                let cellClasses = 'py-1';
                
                if (onDateRangeChange) {
                    if (isStartDate && isEndDate) {
                         dayClasses += ' bg-brand-blue-700 text-white rounded-full font-bold shadow-md';
                    } else if (isStartDate) {
                        dayClasses += ' bg-brand-blue-700 text-white rounded-l-full font-bold';
                        cellClasses += ' bg-brand-blue-50 rounded-l-full';
                    } else if (isEndDate) {
                        dayClasses += ' bg-brand-blue-700 text-white rounded-r-full font-bold';
                        cellClasses += ' bg-brand-blue-50 rounded-r-full';
                    } else if (isInRange) {
                        dayClasses += ' text-brand-blue-800 rounded-none';
                        cellClasses += ' bg-brand-blue-50';
                    } else {
                        dayClasses += ' rounded-full hover:bg-gray-100';
                    }
                } else if (onDateChange) {
                     dayClasses += isSelected ? 'bg-brand-blue-100 text-brand-blue-700 font-bold ring-2 ring-brand-blue-600 rounded-full' : 'hover:bg-gray-100 rounded-full';
                }

                days.push(
                    <div key={day.toISOString()} className={`flex justify-center items-center ${cellClasses}`}>
                        <button onClick={() => handleDayClick(day)} className={`${baseButtonClasses} ${dayClasses}`}>
                            {day.getDate()}
                            {isHighlighted && !isSelected && !isStartDate && !isEndDate && (
                                <span className="absolute bottom-1 h-1 w-1 bg-brand-blue-600 rounded-full"></span>
                            )}
                        </button>
                    </div>
                );
                date.setDate(date.getDate() + 1);
            }
            rows.push(
                <div key={week} className="grid grid-cols-7">
                    {days}
                </div>
            );
        }
        return <div className="p-1">{rows}</div>;
    };

    return (
        <div className="bg-white border border-gray-200 rounded-lg">
            {renderHeader()}
            {renderDaysOfWeek()}
            {renderCells()}
        </div>
    );
};

export default Calendar;