// localStorage throws when the user blocks site data or the quota is used up. Preferences
// are a convenience, so the app then simply starts with the defaults every time.

export const readPreference = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

export const writePreference = (key: string, value: string): void => {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* not remembered */
  }
};
