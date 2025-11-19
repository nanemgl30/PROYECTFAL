// utils/date.ts

/**
 * Parses a date string in "dd-mm-yyyy" format and returns a Date object.
 * Returns null if the format is invalid.
 */
export const parseDDMMYYYY = (dateString: string): Date | null => {
    if (!dateString || typeof dateString !== 'string') return null;
    const parts = dateString.split('-');
    if (parts.length !== 3) return null;
    
    const day = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1; // Month is 0-indexed in JS Date
    const year = parseInt(parts[2], 10);

    if (isNaN(day) || isNaN(month) || isNaN(year)) return null;

    const date = new Date(year, month, day);
    // Basic validation to check if the constructed date is valid
    if (date.getFullYear() === year && date.getMonth() === month && date.getDate() === day) {
        return date;
    }
    return null;
};

/**
 * Formats a date string from "yyyy-mm-dd" (input format) to "dd-mm-yyyy" (display format).
 * Can also accept a Date object.
 */
export const formatDateToDDMMYYYY = (dateInput: string | Date): string => {
    try {
        // The input type="date" returns "yyyy-mm-dd". The replace ensures cross-browser compatibility for the Date constructor.
        const date = typeof dateInput === 'string' ? new Date(dateInput.replace(/-/g, '/')) : dateInput;
        if (isNaN(date.getTime())) return '';
        
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();

        return `${day}-${month}-${year}`;
    } catch (e) {
        return '';
    }
};

/**
 * Formats a date string from "dd-mm-yyyy" (display format) to "yyyy-mm-dd" (input format).
 */
export const formatDateToYYYYMMDD = (dateString: string): string => {
    const date = parseDDMMYYYY(dateString);
    if (!date) return '';

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
};

/**
 * Formats a Date object to a 'YYYY-MM-DD' string, ignoring timezone offsets.
 */
export const toYYYYMMDD = (date: Date): string => {
    if (!date || isNaN(date.getTime())) return '';
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};
