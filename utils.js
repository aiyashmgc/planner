// utils.js
// Shared utilities for planner and dashboard

// Exported as ES module for import in script.js and dashboard.js

export function generateUUID() {
  // Simple UUID generator
  return 'xxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0,
      v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Downloads the given element as an image (PNG) using html2canvas.
 * @param {HTMLElement} element 
 * @param {string} filename 
 */
export async function downloadPageAsImage(element, filename = 'download.png') {
  try {
    const canvas = await html2canvas(element, { scrollY: -window.scrollY, useCORS: true });
    const link = document.createElement('a');
    link.download = filename;
    link.href = canvas.toDataURL('image/png');
    link.click();
  } catch (error) {
    alert('Error generating image: ' + error.message);
  }
}

/**
 * Format a Date object or date string to dd/mm/yyyy
 * @param {Date|string} date 
 * @returns {string}
 */
export function formatDateDDMMYYYY(date) {
  const d = typeof date === 'string' ? new Date(date) : date;
  if (!(d instanceof Date) || isNaN(d)) return '';
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

/**
 * Parses a date string in dd/mm/yyyy format to Date object.
 * Returns null if invalid.
 * @param {string} str
 * @returns {Date|null}
 */
export function parseDateDDMMYYYY(str) {
  if (!str) return null;
  const parts = str.split('/');
  if (parts.length !== 3) return null;
  const day = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1; // zero-based
  const year = parseInt(parts[2], 10);
  const date = new Date(year, month, day);
  if (date && date.getDate() === day && date.getMonth() === month && date.getFullYear() === year) {
    return date;
  }
  return null;
}

/**
 * Converts Date to yyyy-mm-dd (ISO format for input[type=date] value)
 * @param {Date|string} date 
 * @returns {string}
 */
export function toISODate(date) {
  const d = typeof date === 'string' ? new Date(date) : date;
  if (!(d instanceof Date) || isNaN(d)) return '';
  return d.toISOString().split('T')[0];
}

/**
 * Returns true if date1 <= date2 (both Date or string)
 * @param {Date|string} date1 
 * @param {Date|string} date2 
 */
export function isDateLessOrEqual(date1, date2) {
  const d1 = typeof date1 === 'string' ? new Date(date1) : date1;
  const d2 = typeof date2 === 'string' ? new Date(date2) : date2;
  if (!(d1 instanceof Date) || !(d2 instanceof Date)) return false;
  return d1.getTime() <= d2.getTime();
}

/**
 * Debounce function for event optimization
 * @param {Function} func 
 * @param {number} wait ms delay
 * @returns {Function}
 */
export function debounce(func, wait = 300) {
  let timeout;
  return function (...args) {
    clearTimeout(timeout);
    timeout = setTimeout(() => func.apply(this, args), wait);
  };
}
