// src/utils/dateHelpers.js

import { format, parseISO } from "date-fns";

/**
 * Formats an ISO date string to the specified format.
 * @param {string} dateString - The ISO date string.
 * @returns {string} - The formatted date string as e.g. "16 Dec 2026, 14:05".
 */
export function formatDate(dateString) {
  return format(parseISO(dateString), "d MMM yyyy, HH:mm");
}
