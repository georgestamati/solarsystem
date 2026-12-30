const pad = (value: number, length = 2): string => String(value).padStart(length, '0');

/** The day in the user's time zone, as date fields write it: 2026-12-30. */
export const toDateValue = (date: Date): string =>
  `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** Noon of a day such as "1969-07-20", or undefined if there is no such day between the two. */
export const parseDateValue = (
  value: string | undefined,
  min: string,
  max: string,
): Date | undefined => {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value < min || value > max) {
    return undefined;
  }
  const date = new Date(`${value}T12:00:00Z`);
  // Browsers disagree on whether 31 February is invalid or in March.
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value) ? date : undefined;
};
