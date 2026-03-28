/**
 * Date utility functions for formatting and parsing dates
 * No external dependencies required
 */

/**
 * Time intervals in milliseconds
 */
const TIME_INTERVALS = {
  year: 365 * 24 * 60 * 60 * 1000,
  month: 30 * 24 * 60 * 60 * 1000,
  week: 7 * 24 * 60 * 60 * 1000,
  day: 24 * 60 * 60 * 1000,
  hour: 60 * 60 * 1000,
  minute: 60 * 1000,
  second: 1000,
} as const;

/**
 * Formats a date as a relative time string (e.g., "2 hours ago", "in 3 days")
 * 
 * @param date - The date to format
 * @param referenceDate - The reference date to compare against (defaults to now)
 * @returns A human-readable relative time string
 * 
 * @example
 * ```typescript
 * formatRelative(new Date(Date.now() - 2 * 60 * 60 * 1000)); // "2 hours ago"
 * formatRelative(new Date(Date.now() + 3 * 24 * 60 * 60 * 1000)); // "in 3 days"
 * ```
 */
export function formatRelative(date: Date, referenceDate: Date = new Date()): string {
  if (!isValidDate(date)) {
    throw new Error('Invalid date provided');
  }
  
  if (!isValidDate(referenceDate)) {
    throw new Error('Invalid reference date provided');
  }

  const diffMs = date.getTime() - referenceDate.getTime();
  const absDiffMs = Math.abs(diffMs);
  const isFuture = diffMs > 0;

  // Handle "just now" case (less than 30 seconds)
  if (absDiffMs < 30 * 1000) {
    return 'just now';
  }

  // Find the appropriate time interval
  for (const [unit, ms] of Object.entries(TIME_INTERVALS)) {
    const value = Math.floor(absDiffMs / ms);
    
    if (value >= 1) {
      const plural = value === 1 ? '' : 's';
      const timeString = `${value} ${unit}${plural}`;
      
      return isFuture ? `in ${timeString}` : `${timeString} ago`;
    }
  }

  return 'just now';
}

/**
 * Formats a date as an ISO 8601 string
 * 
 * @param date - The date to format
 * @returns ISO 8601 formatted string
 * 
 * @example
 * ```typescript
 * formatISO(new Date('2023-12-25T10:30:00Z')); // "2023-12-25T10:30:00.000Z"
 * ```
 */
export function formatISO(date: Date): string {
  if (!isValidDate(date)) {
    throw new Error('Invalid date provided');
  }

  return date.toISOString();
}

/**
 * Parses various date string formats into a Date object
 * Supports ISO 8601, common US formats, and timestamp strings
 * 
 * @param dateString - The date string to parse
 * @returns Parsed Date object
 * 
 * @example
 * ```typescript
 * parseDate('2023-12-25'); // Date object for Dec 25, 2023
 * parseDate('12/25/2023'); // Date object for Dec 25, 2023
 * parseDate('1703491200000'); // Date object from timestamp
 * ```
 */
export function parseDate(dateString: string): Date {
  if (typeof dateString !== 'string' || dateString.trim() === '') {
    throw new Error('Date string cannot be empty');
  }

  const trimmed = dateString.trim();
  
  // Try parsing as timestamp (string of digits)
  if (/^\d+$/.test(trimmed)) {
    const timestamp = parseInt(trimmed, 10);
    // Handle both seconds and milliseconds timestamps
    const date = new Date(timestamp < 10000000000 ? timestamp * 1000 : timestamp);
    
    if (isValidDate(date)) {
      return date;
    }
  }

  // Try parsing ISO 8601 format
  if (/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}(\.\d{3})?Z?)?$/.test(trimmed)) {
    const date = new Date(trimmed);
    if (isValidDate(date)) {
      return date;
    }
  }

  // Try parsing MM/DD/YYYY or MM-DD-YYYY format
  const usDateMatch = trimmed.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (usDateMatch) {
    const [, month, day, year] = usDateMatch;
    const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
    if (isValidDate(date)) {
      return date;
    }
  }

  // Try parsing DD/MM/YYYY or DD-MM-YYYY format (European)
  const euDateMatch = trimmed.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (euDateMatch) {
    const [, day, month, year] = euDateMatch;
    const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
    if (isValidDate(date)) {
      return date;
    }
  }

  // Try parsing YYYY/MM/DD or YYYY-MM-DD format
  const isoDateMatch = trimmed.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/);
  if (isoDateMatch) {
    const [, year, month, day] = isoDateMatch;
    const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
    if (isValidDate(date)) {
      return date;
    }
  }

  // Fallback to native Date parsing
  const fallbackDate = new Date(trimmed);
  if (isValidDate(fallbackDate)) {
    return fallbackDate;
  }

  throw new Error(`Unable to parse date string: ${dateString}`);
}

/**
 * Validates if a Date object represents a valid date
 * 
 * @param date - The date to validate
 * @returns True if the date is valid, false otherwise
 */
function isValidDate(date: Date): boolean {
  return date instanceof Date && !isNaN(date.getTime());
}

/**
 * Type guard to check if a value is a Date object
 * 
 * @param value - The value to check
 * @returns True if the value is a Date object
 */
export function isDate(value: unknown): value is Date {
  return value instanceof Date;
}

/**
 * Creates a new Date object with the time set to the start of the day (00:00:00.000)
 * 
 * @param date - The date to get the start of day for
 * @returns New Date object at start of day
 */
export function startOfDay(date: Date): Date {
  if (!isValidDate(date)) {
    throw new Error('Invalid date provided');
  }

  const newDate = new Date(date);
  newDate.setHours(0, 0, 0, 0);
  return newDate;
}

/**
 * Creates a new Date object with the time set to the end of the day (23:59:59.999)
 * 
 * @param date - The date to get the end of day for
 * @returns New Date object at end of day
 */
export function endOfDay(date: Date): Date {
  if (!isValidDate(date)) {
    throw new Error('Invalid date provided');
  }

  const newDate = new Date(date);
  newDate.setHours(23, 59, 59, 999);
  return newDate;
}