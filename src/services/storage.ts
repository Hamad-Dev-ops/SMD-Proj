/**
 * Thin, never-throwing wrapper around AsyncStorage. Every call resolves to a
 * typed result so screens can show a message instead of crashing.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

export type StorageResult<T> = { ok: true; value: T } | { ok: false; error: string };

export async function readJson(key: string): Promise<StorageResult<unknown | null>> {
  let raw: string | null;
  try {
    raw = await AsyncStorage.getItem(key);
  } catch (e) {
    return { ok: false, error: `read failed: ${String(e)}` };
  }
  if (raw === null) return { ok: true, value: null };
  try {
    return { ok: true, value: JSON.parse(raw) as unknown };
  } catch {
    return { ok: false, error: 'corrupt data' };
  }
}

export async function writeJson(key: string, value: unknown): Promise<StorageResult<void>> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
    return { ok: true, value: undefined };
  } catch (e) {
    return { ok: false, error: `write failed: ${String(e)}` };
  }
}

export async function removeKey(key: string): Promise<StorageResult<void>> {
  try {
    await AsyncStorage.removeItem(key);
    return { ok: true, value: undefined };
  } catch (e) {
    return { ok: false, error: `remove failed: ${String(e)}` };
  }
}

/** Copy an unreadable value aside before it is replaced (best effort). */
export async function backupRaw(key: string): Promise<void> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (raw !== null) await AsyncStorage.setItem(`${key}.corrupt-backup`, raw);
  } catch {
    // ignore: backup is best effort only
  }
}
