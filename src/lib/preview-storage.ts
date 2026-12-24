/**
 * Browser storage for the preview's stand-in accounts and applications. Reading never fails:
 * browsers can block storage, and what's in it can be damaged. Saving does fail, so the screens
 * can say so. It goes away with the mocks.
 */
export function readText(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function readRecord<Value>(key: string): Record<string, Value> {
  try {
    const saved: unknown = JSON.parse(readText(key) ?? "{}");
    const isRecord = saved !== null && typeof saved === "object" && !Array.isArray(saved);
    return isRecord ? (saved as Record<string, Value>) : {};
  } catch {
    return {};
  }
}

export const saveText = (key: string, text: string) => localStorage.setItem(key, text);

export const saveRecord = (key: string, record: object) => saveText(key, JSON.stringify(record));

export const remove = (key: string) => localStorage.removeItem(key);
