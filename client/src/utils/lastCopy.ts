/** The last public data this browser loaded, to show while the server can't be reached. */
export interface LastCopy<T> { savedAt: number; data: T }

export function saveCopy<T>(key: string, data: T): T {
  try {
    localStorage.setItem(`nectar-copy:${key}`, JSON.stringify({ savedAt: Date.now(), data }));
  } catch { /* Private windows and full storage: the page works without a copy */ }
  return data;
}

export function readCopy<T>(key: string): LastCopy<T> | null {
  try {
    return JSON.parse(localStorage.getItem(`nectar-copy:${key}`) ?? "null");
  } catch {
    return null;
  }
}

/** For refetchInterval: a failed request tries again by itself until it works. */
export const retryWhileFailing = (query: { state: { status: string } }) => (query.state.status === "error" ? 8000 : false);
