/* Small notes on the device: the chosen cinema, the theme, a guest's tickets and films. A blocked storage is not an error. */
export const remember = (key: string, value: unknown) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* The choice then lasts until the page is closed. */ }
};
export const recall = <T>(key: string, fallback: T): T => {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : JSON.parse(value) as T;
  } catch { return fallback; }
};
export const forget = (key: string) => {
  try { localStorage.removeItem(key); } catch { /* Nothing was stored. */ }
};
