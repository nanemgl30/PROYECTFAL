import React, { useState, useRef, useEffect } from 'react';
import Calendar from './Calendar';
import { CalendarIcon } from './icons/CalendarIcon';
import { formatDateToDDMMYYYY, parseDDMMYYYY } from '../utils/date';

interface DatePickerInputProps {
    selectedDate: Date | null;
    onDateChange: (date: Date | null) => void;
    placeholder?: string;
}

const DatePickerInput: React.FC<DatePickerInputProps> = ({ selectedDate, onDateChange, placeholder = 'dd-mm-aaaa' }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [inputValue, setInputValue] = useState('');
    const wrapperRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        setInputValue(selectedDate ? formatDateToDDMMYYYY(selectedDate) : '');
    }, [selectedDate]);

    const handleClickOutside = (event: MouseEvent) => {
        if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
            setIsOpen(false);
        }
    };

    useEffect(() => {
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    const handleDateSelect = (date: Date) => {
        onDateChange(date);
        setIsOpen(false);
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setInputValue(e.target.value);
    };

    const handleInputBlur = () => {
        const parsedDate = parseDDMMYYYY(inputValue);
        if (parsedDate) {
            onDateChange(parsedDate);
        } else {
            setInputValue(selectedDate ? formatDateToDDMMYYYY(selectedDate) : '');
        }
    };

    return (
        <div className="relative" ref={wrapperRef}>
            <div className="relative">
                <input
                    type="text"
                    value={inputValue}
                    onChange={handleInputChange}
                    onBlur={handleInputBlur}
                    onFocus={() => setIsOpen(true)}
                    placeholder={placeholder}
                    className="block w-full px-3 py-2 pl-10 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-brand-blue-700 sm:text-sm bg-white text-gray-900"
                />
                <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
            </div>
            {isOpen && (
                <div className="absolute z-50 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg">
                    <Calendar
                        selectedDate={selectedDate || new Date()}
                        onDateChange={handleDateSelect}
                    />
                </div>
            )}
        </div>
    );
};

export default DatePickerInput;