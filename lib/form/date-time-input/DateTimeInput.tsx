import React, { useEffect, useId, useLayoutEffect, useRef, useState, type ChangeEvent } from 'react';
import {
    addMonths,
    format,
    getDate,
    getDay,
    getDaysInMonth,
    getHours,
    getMinutes,
    getMonth,
    getSeconds,
    getYear,
    isValid,
    parse,
    subMonths
} from 'date-fns';
import { UTCDate } from '@date-fns/utc';
import { CalendarDaysIcon, ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/16/solid';
import { useSelector } from '@tanstack/react-form';

import { config, localization } from '../../utils/constants';
import { Button } from '../../general';
import { ElementWrapper } from '../wrapper/ElementWrapper';
import type { DateTimeInputProps, Day, Month, Slot } from './DateTimeInput.types';
import { WeekDay } from './WeekDay';
import { useFieldContext } from '../../hooks/form-context';
import { isNotBlank } from '../../utils/string-utils';

const theme = {
    action: {
        button: 'min-w-[30px] min-h-[30px]',
        rightWrapper: 'border-l'
    },
    calendar: {
        wrapper: 'tope-ui-calendar absolute rounded-sm border shadow-sm',
        base: 'flex size-full flex-col',
        btns: 'flex flex-row gap-xl border-b p-md',
        btnPrev: 'min-w-[50px] min-h-[40px]',
        btnMiddle: 'min-w-[50px] min-h-[40px] flex-1',
        btnNext: 'min-w-[50px] min-h-[40px]',
        years: 'grid max-h-[184px] flex-1 grid-cols-4 gap-md overflow-auto p-md',
        yearBtn: 'w-full min-w-full min-h-[32px]',
        months: 'grid h-full max-h-[184px] min-h-[184px] flex-1 grid-cols-4 gap-md p-md',
        monthBtn: 'flex-1',
        days: 'm-md h-none flex-1 table-fixed border-collapse',
        daysWrapper: 'flex flex-1 flex-row',
        daysHeader: 'h-3xl max-h-3xl w-[14.2857%]',
        daysColumn: 'h-3xl max-h-3xl w-[14.2857%] p-xs',
        dayBtn: 'p-sm w-full! h-full!',
        times: 'visible max-h-[184px] w-[80px] overflow-y-scroll border-l p-md',
        timeBtn: 'border-none',
        timesListItems: 'h-3xl'
    },
    fullWidth: 'w-full',
    flex: 'flex',
    input: 'min-w-[0px] min-h-[30px] flex-1 px-md focus:outline-none'
} as const;

const bgColor = {
    selected: 'bg-primary-light!',
    today: 'border border-primary-light!'
} as const;

const unknownDate = 'UNKNOWN';
const isoDateTimeFormat = "yyyy-MM-dd'T'HH:mm:ss";
const isoDateFormat = 'yyyy-MM-dd';
const minYear = 1900;
const maxYear = 2100;

/** Parse only the stored local calendar format; never convert an absolute timestamp. */
const parseLocalValue = (value: string, hasTime: boolean): UTCDate => {
    const pattern = hasTime ? /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/ : /^\d{4}-\d{2}-\d{2}$/;
    if (!pattern.test(value)) return new UTCDate(NaN);
    const date = parse(value, hasTime ? isoDateTimeFormat : isoDateFormat, new UTCDate(2000, 0, 1));
    return isValid(date) && getYear(date) >= minYear && getYear(date) <= maxYear ? date : new UTCDate(NaN);
};

const MonthDirection = {
    PREVIOUS: 'PREVIOUS',
    NEXT: 'NEXT'
} as const;

type MonthDirectionType = (typeof MonthDirection)[keyof typeof MonthDirection];

const yearsRange: number[] = [];
for (let i = minYear; i <= maxYear; i++) {
    yearsRange.push(i);
}

/** Tries to parse a date string using multiple date-fns patterns, in the given order. Used in dateTime picker.
 * The first pattern that produces a valid date wins; the remaining patterns are not tried.
 * @param {string} rawValue - The raw user input to be parsed (e.g., "1.1.2025 10:11:23").
 * @param {string[]} patterns - List of date-fns patterns to try (e.g., ["dd.MM.yyyy HH:mm:ss", "d.M.yyyy H:mm:ss"]).
 * @returns {Date | null} The parsed Date object, or null if none of the patterns match.
 * @example
 * // Returns Date for 1 January 2025, 10:11:23 (first pattern fails, second one matches)
 * parseWithFormats("1.1.2025 10:11:23", ["dd.MM.yyyy HH:mm:ss", "d.M.yyyy H:mm:ss"]);
 * @example
 * // Returns null (no pattern matches)
 * parseWithFormats("invalid", ["dd.MM.yyyy HH:mm:ss", "d.M.yyyy H:mm:ss"]);
 */
const parseWithFormats = (rawValue: string, patterns: string[]): Date | null => {
    for (const pattern of patterns) {
        const date = parse(rawValue, pattern, new UTCDate(2000, 0, 1));
        if (isValid(date)) {
            return date;
        }
    }
    return null;
};

/** Generate time slots
 * @param {number} interval number in minutes between slots
 * @returns {Slot[]} array with defined slot interval
 * - label: human readable time (HH:mm)
 * - minute: total time in minutes from start of the day
 * @example
 * // Returns [{ label: "00:00", minute: 0 }, { label: "00:15", minute: 15 }, ...]
 * generateTimeSlots(15);
 * @example
 * // Returns [{ label: "00:00", minute: 0 }, { label: "01:00", minute: 60 }, ...]
 * generateTimeSlots(60);
 */
const generateTimeSlots = (interval: number): Slot[] => {
    if (interval === 0) {
        return [];
    }

    if (!Number.isFinite(interval) || !Number.isInteger(interval) || interval < 0 || interval > 1440) {
        throw new RangeError('DateTimeInput slots must be between 0 and 1440.');
    }

    const slots: Slot[] = [];
    const minutesInDay = 24 * 60; // 1440 minutes a day
    for (let totalMinutes = 0; totalMinutes < minutesInDay; totalMinutes += interval) {
        // Calculate hours and remaining minutes
        const hour = Math.floor(totalMinutes / 60);
        const minute = totalMinutes % 60;

        const hh = hour.toString().padStart(2, '0');
        const mm = minute.toString().padStart(2, '0');

        slots.push({ label: `${hh}:${mm}`, minute: totalMinutes });
    }
    return slots;
};

/** Format a user-input date string into a ISO string.
 * @param {string | undefined} dateTime - The raw date/time string from the input field.
 * @param {boolean} hasTime - Flag to determine the output format (Date vs DateTime).
 * @param {string} inputFormatPattern - The pattern used to parse the input (e.g., 'dd.MM.yyyy HH:mm:ss').
 * @returns {string} A string in "yyyy-MM-dd" or "yyyy-MM-dd'T'HH:mm:ss" format, or '' if dateTime is empty string or 'UNKNOWN' if dateTime is invalid.
 * @example
 * // Input: "26.03.2026", Pattern: "dd.MM.yyyy" -> Returns "2026-03-26"
 * formatToISO("26.03.2026", false, dateFormat);
 * @example
 * // Input: "", Pattern: Pattern: "dd.MM.yyyy" -> Returns ""
 * formatToISO("", false, dateFormat);
 * @example
 * // Input: "26.02.300", Pattern: "dd.MM.yyyy" -> Returns "UNKNOWN"
 * formatToISO("26.02.300", false, dateFormat);
 */
const formatToISO = (dateTime: string | undefined, hasTime: boolean, inputFormatPattern: string[]): string => {
    if (!dateTime?.trim()) return '';
    const parsedDate = parseWithFormats(dateTime, inputFormatPattern); // convert string into Date object according formatPattern
    if (parsedDate === null || !isValid(parsedDate) || getYear(parsedDate) < minYear || getYear(parsedDate) > maxYear) {
        // 'Invalid format or year out of the range');
        return unknownDate;
    } else {
        return hasTime ? format(parsedDate, isoDateTimeFormat) : format(parsedDate, isoDateFormat);
    }
};

/** Converts a ISO date string (YYYY-MM-DD[THH:mm:ss]) into a user-friendly display format based on a pattern
 * @param {string | null} dateTime - The ISO date string to be formatted (from an API).
 * @param {string} inputFormatPattern - The expected display pattern (e.g., 'dd.MM.yyyy HH:mm:ss').
 * @returns {string} The formatted date string, or an empty string if the input is invalid or null.
 * @example
 * // Returns "26.03.2026"
 * formatFromISO("2026-03-26", ["dd.MM.yyyy"], false);
 * @example
 * // Returns "26.03.2026 09:30:12"
 * formatFromISO("2026-03-26T09:30:12", ["dd.MM.yyyy HH:mm:ss"], true);
 * @example
 * // Returns "" (empty string)
 * formatFromISO(null, ["dd.MM.yyyy"], false);
 */
const formatFromISO = (dateTime: string | null, inputFormatPattern: string[], hasTime: boolean): string => {
    if (!dateTime || dateTime.trim() === unknownDate) return '';
    try {
        // Convert ISO string to Date object first to ensure compatibility with date-fns format()
        const date = parseLocalValue(dateTime, hasTime);

        // Check if the parsed date is valid
        if (!isValid(date) || getYear(date) < minYear || getYear(date) > maxYear) {
            return '';
        }
        const formatStr = inputFormatPattern.at(0);
        if (!isNotBlank(formatStr)) {
            throw new Error('inputFormatPattern must contain at least single pattern');
        }
        return format(date, formatStr);
    } catch {
        return '';
    }
};

/** Formats a date and time into a string based on a provided pattern. Used in dateTime picker.
 * @param {number | null} year - The selected year.
 * @param {number | null} month - The selected 0-indexed month (0-11).
 * @param {number | null} date - The salected day of the month (1-31).
 * @param {number | null} minutes - Selected total minutes from midnight.
 * @param {string} inputFormatPattern - The expected date-fns pattern (e.g., ["dd.MM.yyyy"] or ["yyyy-MM-dd"]). Pics first item from array.
 * @returns {string} The formatted date string.
 */
const formatDate = (
    year: number | null,
    month: number | null,
    date: number | null,
    minutes: number | null,
    seconds: number | null,
    inputFormatPattern: string[]
): string => {
    if (year !== null && month !== null && date !== null) {
        // if minutes or seconds are null, use 0 as midnight
        const hour = minutes === null ? 0 : Math.floor(minutes / 60);
        const min = minutes === null ? 0 : minutes % 60;
        const sec = seconds ?? 0;
        // Create date Object
        const dateObj = new UTCDate(year, month, date, hour, min, sec);

        // check, if dateObj is valid
        if (!isValid(dateObj) || year < minYear || year > maxYear) {
            throw new Error('Invalid date or year out of the range');
        }

        const formatStr = inputFormatPattern.at(0);
        if (!isNotBlank(formatStr)) {
            throw new Error('inputFormatPattern must contain at least single pattern');
        }
        // format date
        return format(dateObj, formatStr);
    } else {
        throw new Error('It is not possible to format date.');
    }
};

/** Local calendar date/time field connected to TanStack Form.
 * Stored values are YYYY-MM-DD or YYYY-MM-DDTHH:mm:ss, without a timezone.
 * @example
 * <form.AppField name="date" children={(field) => <field.DateTimeInput />} />
 * @example
 * <form.AppField name="dateTime" children={(field) => <field.DateTimeInput type="dateTime" slots={30} />} />
 */
export const DateTimeInput: React.FC<DateTimeInputProps> = ({
    id,
    label,
    hint,
    error,
    type = 'date',
    lastDayInWeek = WeekDay.Sunday,
    slots = 15,
    inputFormat,
    placeholder,
    inputIconTitle,
    closeDateTimePickerIfSelected = true,
    'data-testid': dataTestId,
    ...props
}) => {
    const field = useFieldContext<string>();
    const rawErrors = useSelector(field.store, (state) => state.meta.errors);
    const isTouched = useSelector(field.store, (state) => state.meta.isTouched);
    const errors = isTouched
        ? rawErrors.map((e) => (typeof e === 'string' ? e : e?.message)).filter((e): e is string => typeof e === 'string' && e.length > 0)
        : [];
    const value = field.state.value;

    const hasTime = type === 'dateTime';
    const allMonths: Month[] = Array.from({ length: 12 }, (_, val) => ({
        label: localization.dateTimeInput.months[val],
        val
    }));

    const [isOpen, setIsOpen] = useState(false);
    const [pickerType, setPickerType] = useState<'day' | 'month' | 'year'>('day');

    const [selectedDate, setSelectedDate] = useState<number | null>(() => {
        if (value) {
            const parsed = parseLocalValue(value, hasTime);
            if (isValid(parsed)) {
                return getDate(parsed);
            }
        }
        return null;
    });
    const [selectedMonth, setSelectedMonth] = useState<number | null>(() => {
        if (value) {
            const parsed = parseLocalValue(value, hasTime);
            if (isValid(parsed)) {
                return getMonth(parsed);
            }
        }
        return null;
    }); // Start from 0
    const [selectedYear, setSelectedYear] = useState<number | null>(() => {
        if (value) {
            const parsed = parseLocalValue(value, hasTime);
            if (isValid(parsed)) {
                return getYear(parsed);
            }
        }
        return null;
    });
    const [selectedMinutes, setSelectedMinutes] = useState<number | null>(() => {
        if (value && hasTime) {
            const parsed = parseLocalValue(value, hasTime);
            if (isValid(parsed)) {
                return getHours(parsed) * 60 + getMinutes(parsed);
            }
        }
        return null;
    });
    const [selectedSeconds, setSelectedSeconds] = useState<number | null>(() => {
        if (value && hasTime) {
            const parsed = parseLocalValue(value, hasTime);
            if (isValid(parsed)) {
                return getSeconds(parsed);
            }
        }
        return null;
    });

    /** Determines the active date-fns format pattern for parsing and formatting.
     * Logic flow:
     * 1. If a custom `inputFormat` is provided via props, it takes the highest priority.
     * 2. If no custom format exists, it falls back to a predefined default pattern based on whether the component is in "DateTime" or "Date-only" mode (`hasTime`).
     */
    const inputFormatPattern = inputFormat ?? (hasTime ? config.dateTimeFormat : config.dateFormat);
    // Offset/timezone and Unix timestamp tokens contradict the local calendar contract.
    if (inputFormatPattern.some((pattern) => /[xXOztT]/.test(pattern.replace(/'[^']*'/g, '')))) {
        throw new Error('DateTimeInput inputFormat must not contain timezone or timestamp tokens.');
    }

    const [inputValue, setInputValue] = useState<string>(formatFromISO(value, inputFormatPattern, hasTime));
    const [prevValue, setPrevValue] = useState(value);
    const activeDayRef = useRef<HTMLLIElement>(null);
    const activeYearRef = useRef<HTMLLIElement>(null);
    const calendarRef = useRef<HTMLDivElement>(null);
    const calendarBtnRef = useRef<HTMLButtonElement>(null);
    const [isTyping, setIsTyping] = useState(false);

    const _id = useId();
    const baseId = id || _id;
    const inputId = `date-input-${baseId}`;

    /** Determines the input placeholder string.
     * Logic flow:
     * 1. If a custom `placeholder` is provided via props, it takes the highest priority.
     * 2. If no custom placeholder exists, it falls back to a predefined default placeholder based on whether the component is in "DateTime" or "Date-only" mode (`hasTime`).
     */
    const inputPlaceholder =
        placeholder ??
        (hasTime ? localization.dateTimeInput.defaultDateTimeInputPlaceholder : localization.dateTimeInput.defaultDateInputPlaceholder);

    const calculateDays = () => {
        // Get day abbreviations (e.g., ["Ne", "Po", "Ut", "St", ...])
        const allDays = localization.dateTimeInput.days;
        // Calculate the index of the first day to display.
        // If Saturday is the last day, Sunday (index 0) becomes the first day.
        // Otherwise, the first day is simply the day following the chosen last day.
        const firstDayInweek = lastDayInWeek === WeekDay.Saturday ? 0 : lastDayInWeek + 1;
        // Split and reassemble the array to rotate it
        const daysAfter = allDays.slice(firstDayInweek);
        const daysBefore = allDays.slice(0, firstDayInweek);
        return [...daysAfter, ...daysBefore];
    };
    /** Array of abbreviated day names, based on the `lastDayInWeek` prop. it calculates the starting day and reorders the abbreviations
     * @example
     * // If lastDayInWeek is Sunday (0), firstDay is 1 (Monday). Result: [Mon, Tue, ..., Sun]
     * // If lastDayInWeek is Saturday (6), firstDay is 0 (Sunday). Result: [Sun, Mon, ..., Sat]
     */
    const days = calculateDays();

    const calculateMonthDays = () => {
        // Fallback to today's date if selectedYear/Month are null
        const usedYear = selectedYear ?? getYear(new Date());
        const usedMonth = selectedMonth ?? getMonth(new Date());

        const daysArray: Day[] = [];
        // Get total number of days in the specific month (e.g., 28, 30, or 31)
        const daysInMonth = getDaysInMonth(new UTCDate(usedYear, usedMonth));

        for (let i = 1; i <= daysInMonth; i++) {
            const currentDay = new UTCDate(usedYear, usedMonth, i);
            daysArray.push({
                date: i, // Numerical date (1-31)
                day: getDay(currentDay) // Day of week index (e.g., 0 for Sunday)
            });
        }

        return daysArray;
    };
    /**  Array of days for the currently selected or active month or today's month.
     * Each day object contains:
     * - `date`: The numerical day of the month (1-31).
     * - `day`: The day of the week index (0-6, where 0 is Sunday)
     */
    const monthsDays = calculateMonthDays();

    /** Transforms aflat array of month days into a 2D array representing calendar weeks with last day of week according  `lastDayInWeek` prop.
     * If the first week doesn't start on the first day of the week, it prepends dates from the end of the previous month.
     * If the last week is incomplete, it appends dates from the start of the next month.
     * @returns {Day[][] | undefined} A 2D array where each inner array represents a week (7 days).
     */
    const getDaysInMonthArray = () => {
        const usedYear = selectedYear ?? getYear(new Date());
        const usedMonth = selectedMonth ?? getMonth(new Date());

        if (monthsDays) {
            const calendarArray = [];
            // Find all indexes where a day matches the 'lastDayInWeek'
            const indexes = monthsDays.flatMap((item, i) => (item.day === lastDayInWeek ? [i] : []));
            let lastIndex = 0;
            indexes.forEach((stopIndex) => {
                const weekArray: Day[] = monthsDays.slice(lastIndex, stopIndex + 1);

                const missingDays = 7 - weekArray.length;
                // Fill the beginning of the first week with dates from the previous month if necessary
                if (missingDays !== 0) {
                    const prevMonthLastDate = getDate(new UTCDate(usedYear, usedMonth, 0));
                    for (let i = 0; i < missingDays; i++) {
                        const prevDate = prevMonthLastDate - i;
                        weekArray.unshift({
                            date: prevDate,
                            day: null // day is null to indicate it's not part of the current month
                        });
                    }
                }
                calendarArray.push(weekArray);
                lastIndex = stopIndex + 1;
            });

            // Handle the final week if there are remaining days after the last 'stopIndex'
            if (lastIndex < monthsDays.length) {
                const weekArray: Day[] = monthsDays.slice(lastIndex);

                const missingDays = 7 - weekArray.length;
                // Fill the end of the last week with dates from the next month
                if (missingDays !== 0) {
                    for (let i = 1; i <= missingDays; i++) {
                        weekArray.push({
                            date: i,
                            day: null // day is null to indicate it's not part of the current month
                        });
                    }
                }
                calendarArray.push(weekArray);
            }
            return calendarArray;
        }
    };

    /** List of time slots generated based on the defined interval (`slots` prop).
     * @returns {Slot[]} An array of time slot objects.
     */
    const timeSlots = generateTimeSlots(slots);

    /** 2D array representing the calendar (weeks and days).
     * @returns {Day[][] | undefined} A 2D array where each sub-array is a week.
     */
    const daysInMonthArray = getDaysInMonthArray();

    /** Calculates the time slot closest to a reference time.
     * @returns {number | null} The total minutes from the start of the day for the nearest slot, or null if no slots are available.
     */
    const getNearestSlot = () => {
        if (!timeSlots || timeSlots.length === 0) {
            return null;
        }
        // Reference time used for comparison (selected value or current time)
        const subtractTime = selectedMinutes ?? getHours(new Date()) * 60 + getMinutes(new Date());
        const nearest = timeSlots.reduce((prev, curr) => {
            // Calculate absolute difference in minutes for both previous and current slots
            const prevDiff = Math.abs(prev.minute - subtractTime);
            const currDiff = Math.abs(curr.minute - subtractTime);

            // Return the slot object that has the smaller difference
            return currDiff < prevDiff ? curr : prev;
        }, timeSlots[0]);
        return nearest.minute;
    };

    /** Automatically scrolls the active time slot into view when the selection changes or the picker for month choosing is opened/closed.
     * @dependency selectedMinutes - Re-runs when the user picks a different time.
     * @dependency pickerType - Re-runs when the month view is opened/closed.
     * @dependency isOpen - Re-runs when the calendar (time) view is opened/closed.
     */
    useEffect(() => {
        if (activeDayRef.current) {
            activeDayRef.current.scrollIntoView({
                behavior: 'auto', // Immediate jump without animation
                block: 'center' // Vertically aligns the item to the middle of the list
            });
        }
    }, [selectedMinutes, pickerType, isOpen]);

    /** Automatically aligns the selected year to the top of the scrollable list.
     * @dependency selectedYear - Re-runs to track the new active year.
     * @dependency pickerType - Re-runs to ensure alignment when the view is opened.
     * @dependency isOpen - Re-runs when the calendar (time) view is opened/closed.
     */
    useLayoutEffect(() => {
        if (activeYearRef.current) {
            // Standard jump to the element
            activeYearRef.current.scrollIntoView({
                behavior: 'auto', // Immediate jump without animation
                block: 'center' // Aligns the selected year to the top of the container
            });
        }
    }, [selectedYear, pickerType, isOpen]);

    /** Synchronizes internal date states by parsing the raw input string according to a format pattern.
     * @param {ChangeEvent<HTMLInputElement>} e - The input change event.
     */
    const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
        setIsTyping(true);
        const rawValue = e.target.value;
        setInputValue(rawValue);

        // Reset all states if the input is cleared by the user
        if (rawValue.trim() === '') {
            setSelectedYear(null);
            setSelectedMonth(null);
            setSelectedDate(null);
            setSelectedMinutes(null);
            setSelectedSeconds(null);
            field.handleChange('');
        } else if (
            inputFormatPattern.some(
                (pattern) => rawValue.trim().length >= pattern.replace(/''|'/g, (quote) => (quote === "''" ? "'" : '')).length
            )
        ) {
            // Use a fixed calendar reference so parsing never inherits today or the machine timezone.
            const parsedDate = parseWithFormats(rawValue, inputFormatPattern);

            // Validate the parsed result
            if (parsedDate !== null && isValid(parsedDate) && getYear(parsedDate) >= minYear && getYear(parsedDate) <= maxYear) {
                // Extract individual components to sync the calendar picker state
                setSelectedYear(getYear(parsedDate));
                setSelectedMonth(getMonth(parsedDate)); // Returns 0-11
                setSelectedDate(getDate(parsedDate));
                if (hasTime) {
                    setSelectedMinutes(getHours(parsedDate) * 60 + getMinutes(parsedDate));
                    setSelectedSeconds(getSeconds(parsedDate));
                }

                const res = hasTime ? format(parsedDate, isoDateTimeFormat) : format(parsedDate, isoDateFormat);
                field.handleChange(res);
            } else {
                // Date is invalid (parsedDate is invalid, or year is out of the range)
                field.handleChange(unknownDate);
            }
        } else {
            // Date is invalid (user is still typing)
            field.handleChange(unknownDate);
        }
    };

    const handleCalendarClose = () => {
        setIsOpen(false);
        setPickerType('day');
    };

    const handleCalendarOpen = () => {
        setIsOpen(true);
    };

    /** Final update when some value from date-tme picker was selected.
     * @param {string} formattedDate - Date-time string formatted according to the inputFormatPattern
     * @param {boolean} [closeDateTimePicker=true] - If date-time picker should be closed after selection
     */
    const handleDateSelection = (formattedDate: string, closeDateTimePicker: boolean = true) => {
        setIsTyping(false);
        setInputValue(formattedDate);
        const res = formatToISO(formattedDate, hasTime, inputFormatPattern);
        field.handleChange(res);
        if (closeDateTimePicker && closeDateTimePickerIfSelected) {
            // close date-time picker
            handleCalendarClose();
        }
    };

    /** Navigates through months.
     * @param {MonthDirectionType} direction - Indicates whether to move to the PREVIOUS or NEXT month.
     */
    const changeMonthHandler = (direction: MonthDirectionType) => {
        // We create a reference date (always the 1st of the month to avoid problems with the length of months)
        const currentlyDisplayedMonth = new UTCDate(selectedYear ?? getYear(new Date()), selectedMonth ?? getMonth(new Date()));
        let newMonth;
        if (direction === MonthDirection.PREVIOUS) {
            newMonth = subMonths(currentlyDisplayedMonth, 1); // Subtract one month using date-fns
            if (getYear(newMonth) < minYear) {
                return; // Don't allow to go belove minYear
            }
        } else if (direction === MonthDirection.NEXT) {
            newMonth = addMonths(currentlyDisplayedMonth, 1); // Add one month using date-fns
            if (getYear(newMonth) > maxYear) {
                return; // Don't allow to go above maxYear
            }
        }

        if (newMonth) {
            const year = getYear(newMonth);
            const month = getMonth(newMonth);
            setSelectedMonth(month);
            setSelectedYear(year);
            // Check if the currently selected day fits within the new month's range
            const daysInMonth = getDaysInMonth(new UTCDate(year, month));
            if (selectedDate) {
                let newDate = selectedDate;
                if (daysInMonth < selectedDate) {
                    // Adjustment: March 31st -> February 28th
                    setSelectedDate(daysInMonth);
                    newDate = daysInMonth;
                }
                // Sync the display value in the input field
                const formattedDate = formatDate(year, month, newDate, selectedMinutes ?? 0, selectedSeconds ?? 0, inputFormatPattern);
                handleDateSelection(formattedDate, false);
            }
        }
    };

    /** Updates the calendar's view when the user changes the month or year.
     * @param {number} year - The newly selected year.
     * @param {Month} month - The month object containing the 0-indexed value.
     */
    const changeMonthAndYearHandler = (year: number, month: Month) => {
        setSelectedYear(year);
        setSelectedMonth(month.val);
        // If a day is already picked, we must sync the text input with the new view
        if (selectedDate !== null) {
            const day = Math.min(selectedDate, getDaysInMonth(new UTCDate(year, month.val, 1)));
            setSelectedDate(day);
            const formattedDate = formatDate(year, month.val, day, selectedMinutes ?? 0, selectedSeconds ?? 0, inputFormatPattern);
            handleDateSelection(formattedDate, false);
        }
        setPickerType('day');
    };

    /** Handles the selection of a new year from the calendar.
     * @param {number} year - The year value selected by the user.
     */
    const changeYearHandler = (year: number) => {
        const _year = Math.max(Math.min(year, maxYear), minYear);

        setSelectedYear(_year);
        // If a day and month is already picked, we must sync the text input with the new year
        if (selectedMonth !== null && selectedDate !== null) {
            const day = Math.min(selectedDate, getDaysInMonth(new UTCDate(_year, selectedMonth, 1)));
            setSelectedDate(day);
            const formattedDate = formatDate(_year, selectedMonth, day, selectedMinutes ?? 0, selectedSeconds ?? 0, inputFormatPattern);
            handleDateSelection(formattedDate, false);
        }
        setPickerType('month');
    };

    /** Updates the calendar's day.
     * @param {Day} d - The newly selected day.
     */
    const changeDayHandler = (d: Day) => {
        if (d.day !== null) {
            // change input text
            const usedYear = selectedYear ?? getYear(new Date());
            const usedMonth = selectedMonth ?? getMonth(new Date());
            const usedMinutes = selectedMinutes ?? getHours(new Date()) * 60 + getMinutes(new Date());
            const usedSeconds = selectedSeconds ?? getSeconds(new Date());
            const formattedDate = formatDate(usedYear, usedMonth, d.date, usedMinutes, usedSeconds, inputFormatPattern);

            if (formattedDate) {
                if (selectedYear === null) {
                    setSelectedYear(usedYear);
                }
                if (selectedMonth === null) {
                    setSelectedMonth(usedMonth);
                }
                setSelectedDate(d.date);
                if (selectedMinutes === null) {
                    setSelectedMinutes(usedMinutes);
                }
                if (selectedSeconds === null) {
                    setSelectedSeconds(usedSeconds);
                }
            }
            handleDateSelection(formattedDate);
        } else {
            throw new Error('Button is not clickable');
        }
    };

    /** Updates the calendar's time.
     * @param {number} minute - The newly selected time.
     */
    const changeTimeHandler = (minute: number) => {
        const usedYear = selectedYear ?? getYear(new Date());
        const usedMonth = selectedMonth ?? getMonth(new Date());
        const usedDate = selectedDate ?? Math.min(getDate(new Date()), getDaysInMonth(new UTCDate(usedYear, usedMonth)));
        // change input text
        const formattedDate = formatDate(
            usedYear,
            usedMonth,
            usedDate,
            minute,
            0, // 0 seconds
            inputFormatPattern
        );
        if (formattedDate) {
            if (selectedYear === null) {
                setSelectedYear(usedYear);
            }
            if (selectedMonth === null) {
                setSelectedMonth(usedMonth);
            }
            if (selectedDate === null) {
                setSelectedDate(usedDate);
            }
            setSelectedMinutes(minute);
            setSelectedSeconds(0);
        }
        handleDateSelection(formattedDate);
    };

    const handleBlur = () => {
        setIsTyping(false);

        // po opustení poľa text zjednotíme na hlavný formát (prvý pattern)
        if (value && value !== unknownDate) {
            setInputValue(formatFromISO(value, inputFormatPattern, hasTime));
        }
        field.handleBlur();
    };

    /** Close date-time picker if it was clicked outside the picker or pressed escape */
    useEffect(() => {
        const handleClickAway = (e: MouseEvent) => {
            const target = e.target as Node;
            // Check if click is inside the calendar or calendar button
            const isInsideContainer = calendarRef.current?.contains(target) || calendarBtnRef.current?.contains(target);
            if (!isInsideContainer) {
                handleCalendarClose();
            }
        };

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                handleCalendarClose();
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickAway);
            document.addEventListener('keydown', handleKeyDown);
            return () => {
                document.removeEventListener('mousedown', handleClickAway);
                document.removeEventListener('keydown', handleKeyDown);
            };
        }
    }, [isOpen]);

    useEffect(() => {
        if (isOpen) {
            calendarRef.current?.showPopover();
        } else {
            calendarRef.current?.hidePopover();
        }
    }, [isOpen]);

    if (value !== prevValue) {
        setPrevValue(value);
        // Preserve typed text, but apply external clears immediately (for example, form.reset()).
        if (value !== unknownDate && (!isTyping || value === '')) {
            setInputValue(formatFromISO(value, inputFormatPattern, hasTime));

            const parsed = parseLocalValue(value, hasTime);
            const valid = isValid(parsed);

            setSelectedYear(valid ? getYear(parsed) : null);
            setSelectedMonth(valid ? getMonth(parsed) : null);
            setSelectedDate(valid ? getDate(parsed) : null);
            setSelectedMinutes(valid && hasTime ? getHours(parsed) * 60 + getMinutes(parsed) : null);
            setSelectedSeconds(valid && hasTime ? getSeconds(parsed) : null);
        }
    }

    return (
        <>
            <ElementWrapper
                label={label}
                hint={hint}
                error={error ?? errors}
                required={props.required}
                disabled={props.disabled}
                elementId={inputId}
                data-testid={dataTestId}
            >
                <input
                    className={theme.input}
                    {...props}
                    data-testid={dataTestId}
                    aria-required={props.required}
                    type='text'
                    id={inputId}
                    placeholder={inputPlaceholder}
                    value={inputValue}
                    name={field.name}
                    onChange={handleInputChange}
                    onBlur={handleBlur}
                />
                <div className={theme.action.rightWrapper}>
                    <Button
                        variant='transparent'
                        showChildren={false}
                        icon={CalendarDaysIcon}
                        ref={calendarBtnRef}
                        onClick={() => {
                            if (!props.readOnly) {
                                if (isOpen) {
                                    handleCalendarClose();
                                } else {
                                    handleCalendarOpen();
                                }
                            }
                        }}
                        disabled={props.disabled}
                        additionalClassName={theme.action.button}
                        style={{ anchorName: `--calendar_${baseId}` }}
                        data-testid={dataTestId ? `${dataTestId}_btn` : undefined}
                    >
                        {inputIconTitle ?? (isOpen ? localization.dateTimeInput.closeCalendar : localization.dateTimeInput.openCalendar)}
                    </Button>
                </div>
            </ElementWrapper>
            <div
                className={theme.calendar.wrapper}
                popover='manual'
                style={{
                    positionAnchor: `--calendar_${baseId}`,
                    width: hasTime ? '384px' : '298px', // width: table -> 7 columns = 7 * 40px = 280px , timeslots -> 80 px, , 'gap-md' -> 8 px
                    minHeight: '243px'
                }}
                ref={calendarRef}
                data-testid={dataTestId ? `${dataTestId}_calendar` : undefined}
            >
                {isOpen && (
                    <div className={theme.calendar.base}>
                        {pickerType === 'day' && (
                            <div className={theme.calendar.btns}>
                                <Button
                                    variant='outline'
                                    showChildren={false}
                                    icon={ChevronLeftIcon}
                                    onClick={() => changeMonthHandler(MonthDirection.PREVIOUS)}
                                    additionalClassName={theme.calendar.btnPrev}
                                    data-testid={dataTestId ? `${dataTestId}_calendar_prev_btn` : undefined}
                                >
                                    {localization.dateTimeInput.previousMonth}
                                </Button>
                                <Button
                                    variant='outline'
                                    onClick={() =>
                                        setPickerType((prev) => {
                                            switch (prev) {
                                                case 'day':
                                                    return 'month';
                                                case 'month':
                                                    return 'year';
                                                case 'year':
                                                    return 'day';
                                            }
                                        })
                                    }
                                    additionalClassName={theme.calendar.btnMiddle}
                                    data-testid={dataTestId ? `${dataTestId}_calendar_middle_btn` : undefined}
                                >
                                    {selectedMonth === null
                                        ? `${localization.dateTimeInput.months[getMonth(new Date())]} `
                                        : `${localization.dateTimeInput.months[selectedMonth]} `}
                                    {selectedYear ?? getYear(new Date())}
                                </Button>
                                <Button
                                    variant='outline'
                                    showChildren={false}
                                    icon={ChevronRightIcon}
                                    onClick={() => changeMonthHandler(MonthDirection.NEXT)}
                                    additionalClassName={theme.calendar.btnNext}
                                    data-testid={dataTestId ? `${dataTestId}_calendar_next_btn` : undefined}
                                >
                                    {localization.dateTimeInput.nextMonth}
                                </Button>
                            </div>
                        )}
                        {pickerType !== 'day' && (
                            <div className={theme.calendar.btns}>
                                <Button
                                    variant='outline'
                                    showChildren={false}
                                    icon={ChevronLeftIcon}
                                    onClick={() => changeYearHandler((selectedYear ?? getYear(new Date())) - 1)}
                                    additionalClassName={theme.calendar.btnPrev}
                                    data-testid={dataTestId ? `${dataTestId}_calendar_prev_btn` : undefined}
                                >
                                    {localization.dateTimeInput.previousYear}
                                </Button>
                                <Button
                                    variant='outline'
                                    onClick={() =>
                                        setPickerType((prev) => {
                                            switch (prev) {
                                                case 'day':
                                                    return 'month';
                                                case 'month':
                                                    return 'year';
                                                case 'year':
                                                    return 'day';
                                            }
                                        })
                                    }
                                    additionalClassName={theme.calendar.btnMiddle}
                                    data-testid={dataTestId ? `${dataTestId}_calendar_middle_btn` : undefined}
                                >
                                    {selectedYear ?? getYear(new Date())}
                                </Button>
                                <Button
                                    variant='outline'
                                    showChildren={false}
                                    icon={ChevronRightIcon}
                                    onClick={() => changeYearHandler((selectedYear ?? getYear(new Date())) + 1)}
                                    additionalClassName={theme.calendar.btnNext}
                                    data-testid={dataTestId ? `${dataTestId}_calendar_next_btn` : undefined}
                                >
                                    {localization.dateTimeInput.nextYear}
                                </Button>
                            </div>
                        )}
                        {pickerType === 'year' && (
                            <ul
                                className={theme.calendar.years}
                                data-testid={dataTestId ? `${dataTestId}_calendar_year_list` : undefined}
                            >
                                {yearsRange.map((year) => {
                                    let yearBgColor = '';
                                    if (year === getYear(new Date())) {
                                        yearBgColor = bgColor.today;
                                    }
                                    if (year === selectedYear) {
                                        yearBgColor = bgColor.selected;
                                    }

                                    return (
                                        <li
                                            key={year}
                                            className={theme.fullWidth}
                                            ref={
                                                year === selectedYear || (selectedYear === null && year === getYear(new Date()))
                                                    ? activeYearRef
                                                    : undefined
                                            }
                                        >
                                            <Button
                                                variant='outline'
                                                additionalClassName={theme.calendar.yearBtn + ' ' + yearBgColor}
                                                onClick={() => changeYearHandler(year)}
                                                data-testid={dataTestId ? `${dataTestId}_calendar_year_list_item_${year}_btn` : undefined}
                                            >
                                                {year}
                                            </Button>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}

                        {pickerType === 'month' && (
                            <ul
                                className={theme.calendar.months}
                                data-testid={dataTestId ? `${dataTestId}_calendar_month_list` : undefined}
                            >
                                {allMonths.map((month) => {
                                    let monthBgColor = '';
                                    if (
                                        month.val === getMonth(new Date()) &&
                                        (selectedYear === getYear(new Date()) || selectedYear === null)
                                    ) {
                                        monthBgColor = bgColor.today;
                                    }
                                    if (month.val === selectedMonth) {
                                        monthBgColor = bgColor.selected;
                                    }
                                    return (
                                        <li
                                            key={month.val}
                                            className={theme.flex}
                                        >
                                            <Button
                                                variant='outline'
                                                additionalClassName={theme.calendar.monthBtn + ' ' + monthBgColor}
                                                onClick={() => {
                                                    changeMonthAndYearHandler(selectedYear ?? getYear(new Date()), month);
                                                }}
                                                data-testid={
                                                    dataTestId ? `${dataTestId}_calendar_month_list_item_${month.val}_btn` : undefined
                                                }
                                            >
                                                {month.label.substring(0, 3)}
                                            </Button>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}

                        {pickerType === 'day' && (
                            <div className={theme.calendar.daysWrapper}>
                                <table
                                    className={theme.calendar.days}
                                    data-testid={dataTestId ? `${dataTestId}_calendar_day_table` : undefined}
                                >
                                    <thead>
                                        <tr>
                                            {days.map((d) => {
                                                return (
                                                    <th
                                                        key={d}
                                                        className={theme.calendar.daysHeader}
                                                        aria-label={d}
                                                        data-testid={
                                                            dataTestId
                                                                ? `${dataTestId}_calendar_day_table_header_${d.substring(0, 2)}`
                                                                : undefined
                                                        }
                                                    >
                                                        {d.substring(0, 2)}
                                                    </th>
                                                );
                                            })}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {daysInMonthArray?.map((cd, idx) => {
                                            return (
                                                <tr key={`week-${idx}-${cd[0].date}-${cd[0].day}`}>
                                                    {cd.map((d) => {
                                                        let dayBgColor = 'border-none';
                                                        if (
                                                            d.day !== null &&
                                                            d.date === getDate(new Date()) &&
                                                            ((selectedMonth === getMonth(new Date()) &&
                                                                selectedYear === getYear(new Date())) ||
                                                                (selectedMonth === null && selectedYear === null))
                                                        ) {
                                                            dayBgColor = bgColor.today;
                                                        }
                                                        if (d.date === selectedDate && d.day !== null) {
                                                            dayBgColor = bgColor.selected;
                                                        }
                                                        return (
                                                            <td
                                                                key={`day-${d.date}-${d.day}`}
                                                                className={theme.calendar.daysColumn}
                                                            >
                                                                <Button
                                                                    variant='outline'
                                                                    additionalClassName={dayBgColor + ' ' + theme.calendar.dayBtn}
                                                                    onClick={() => changeDayHandler(d)}
                                                                    disabled={d.day === null}
                                                                    data-testid={
                                                                        dataTestId
                                                                            ? `${dataTestId}_calendar_day_table_body_${d.date}_${d.day}_btn`
                                                                            : undefined
                                                                    }
                                                                >
                                                                    {d.date ?? ''}
                                                                </Button>
                                                            </td>
                                                        );
                                                    })}
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                                {hasTime && (
                                    <ul
                                        className={theme.calendar.times}
                                        data-testid={dataTestId ? `${dataTestId}_calendar_time_list` : undefined}
                                    >
                                        {timeSlots.map((ts) => {
                                            const isSelected = ts.minute === selectedMinutes;
                                            const isNearestSlot = isSelected || ts.minute === getNearestSlot();
                                            return (
                                                <li
                                                    key={ts.minute}
                                                    ref={isNearestSlot ? activeDayRef : null}
                                                    className={theme.calendar.timesListItems}
                                                >
                                                    <Button
                                                        variant='outline'
                                                        showChildren={true}
                                                        additionalClassName={
                                                            (isSelected ? 'bg-primary-light!' : '') + ' ' + theme.calendar.timeBtn
                                                        }
                                                        onClick={() => changeTimeHandler(ts.minute)}
                                                        data-testid={
                                                            dataTestId
                                                                ? `${dataTestId}_calendar_time_list_item_${ts.minute}_btn`
                                                                : undefined
                                                        }
                                                    >
                                                        {ts.label}
                                                    </Button>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </>
    );
};
