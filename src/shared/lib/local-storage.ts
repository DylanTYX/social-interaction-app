/** `null` when the key is unset, `undefined` when storage is unavailable. */
export function readLocalStorage(key: string): string | null | undefined {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return undefined;
  }
}

/** Saves a value, or does nothing when storage is full or blocked. */
export function writeLocalStorage(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Private browsing: the preference lasts for this page only.
  }
}
