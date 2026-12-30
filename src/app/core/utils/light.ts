/** Kilometres per second, rounded */
export const SPEED_OF_LIGHT = 299_792;

const SECONDS_PER_HOUR = 3600;

export const lightHours = (km: number): number => km / SPEED_OF_LIGHT / SECONDS_PER_HOUR;
