import React, { useState, useEffect, useRef } from 'react';

interface AutocompleteInputProps<T> {
    label: string;
    placeholder: string;
    items: T[];
    value: T | null;
    onValueChange: (value: T | null) => void;
    filter: (item: T, term: string) => boolean;
    renderItem: (item: T) => string;
    displayValue: (item: T) => string;
    disabled?: boolean;
}

const AutocompleteInput = <T extends { id: string }>({
    label,
    placeholder,
    items,
    value,
    onValueChange,
    filter,
    renderItem,
    displayValue,
    disabled = false
}: AutocompleteInputProps<T>) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [suggestions, setSuggestions] = useState<T[]>([]);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [activeIndex, setActiveIndex] = useState(-1);
    const wrapperRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        setSearchTerm(value ? displayValue(value) : '');
    }, [value, displayValue]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
                setShowSuggestions(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newSearchTerm = e.target.value;
        setSearchTerm(newSearchTerm);
        onValueChange(null);
        setActiveIndex(-1);

        if (newSearchTerm) {
            const filtered = items.filter(item => filter(item, newSearchTerm.toLowerCase())).slice(0, 10);
            setSuggestions(filtered);
            setShowSuggestions(true);
        } else {
            setShowSuggestions(false);
        }
    };

    const handleSelect = (item: T) => {
        onValueChange(item);
        setSearchTerm(displayValue(item));
        setShowSuggestions(false);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (showSuggestions && suggestions.length > 0) {
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIndex(prev => (prev < suggestions.length - 1 ? prev + 1 : prev));
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIndex(prev => (prev > 0 ? prev - 1 : 0));
            } else if (e.key === 'Enter') {
                e.preventDefault();
                if (activeIndex >= 0) {
                    handleSelect(suggestions[activeIndex]);
                }
            } else if (e.key === 'Escape') {
                setShowSuggestions(false);
            }
        }
    };

    const labelStyles = "block text-sm font-medium text-gray-700 mb-1";
    const commonInputStyles = "block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-brand-blue-700 sm:text-sm bg-white text-gray-900 disabled:bg-gray-100";

    return (
        <div className="relative" ref={wrapperRef}>
            <label className={labelStyles}>{label}</label>
            <input
                type="text"
                value={searchTerm}
                onChange={handleChange}
                onKeyDown={handleKeyDown}
                onFocus={() => { if (searchTerm) setShowSuggestions(true); }}
                placeholder={placeholder}
                disabled={disabled}
                className={commonInputStyles}
            />
            {showSuggestions && suggestions.length > 0 && (
                <ul className="absolute z-20 w-full bg-white border border-gray-300 rounded-md mt-1 max-h-60 overflow-y-auto shadow-lg">
                    {suggestions.map((item, index) => (
                        <li
                            key={item.id}
                            onClick={() => handleSelect(item)}
                            className={`px-3 py-2 cursor-pointer text-sm ${activeIndex === index ? 'bg-brand-blue-600 text-white' : 'hover:bg-gray-100'}`}
                        >
                            {renderItem(item)}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

export default AutocompleteInput;