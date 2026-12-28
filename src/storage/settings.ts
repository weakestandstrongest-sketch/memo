/**
 * Device settings: the passcode lock and the display options.
 *
 * Saved in this browser only (separately from the notes), so the PC and the iPhone each have their own lock.
 */
import { useSyncExternalStore } from 'react';
import type { KeyValueStore } from './localStorageAdapter';

export const SETTINGS_KEY = 'my-universe:settings:v1';

/** Minutes the app may stay in the background before it locks again. 0 = right away. */
export const AUTO_LOCK_OPTIONS = [0, 1, 5, 15, 60] as const;
export interface LockSettings {
  enabled: boolean;
  /** Salted hash of the passcode (see security/passcode.ts). */
  hash: string;
  salt: string;
  /** Number of digits, so the lock screen can check automatically after the last digit. */
  length: number;
  autoLockMinutes: number;
}

export interface DisplaySettings {
  /** Selecting a star gathers its connected stars around it (display only). */
  focusMode: boolean;
  /** The sky color follows the time of day. */
  timeSky: boolean;
  /** Play the opening animation when the app starts (read early by index.html). */
  splash: boolean;
}

export interface Settings {
  lock: LockSettings;
  display: DisplaySettings;
}

export function defaultSettings(): Settings {
  return {
    lock: { enabled: false, hash: '', salt: '', length: 0, autoLockMinutes: 5 },
    display: { focusMode: true, timeSky: true, splash: true },
  };
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Turns stored JSON into valid settings; anything invalid falls back to the default. */
export function sanitizeSettings(raw: unknown): Settings {
  const d = defaultSettings();
  if (!isObject(raw)) return d;
  const lock = isObject(raw.lock) ? raw.lock : {};
  const display = isObject(raw.display) ? raw.display : {};

  const hash = typeof lock.hash === 'string' && /^[0-9a-f]{64}$/.test(lock.hash) ? lock.hash : '';
  const salt = typeof lock.salt === 'string' && lock.salt.length > 0 ? lock.salt : '';
  const length = typeof lock.length === 'number' && lock.length >= 4 && lock.length <= 8 ? lock.length : 0;
  const autoLock = (AUTO_LOCK_OPTIONS as readonly number[]).includes(lock.autoLockMinutes as number)
    ? (lock.autoLockMinutes as number)
    : d.lock.autoLockMinutes;
  return {
    lock: {
      // A lock without a usable passcode would lock you out, so it counts as "off".
      enabled: lock.enabled === true && hash !== '' && salt !== '' && length > 0,
      hash,
      salt,
      length,
      autoLockMinutes: autoLock,
    },
    display: {
      focusMode: typeof display.focusMode === 'boolean' ? display.focusMode : d.display.focusMode,
      timeSky: typeof display.timeSky === 'boolean' ? display.timeSky : d.display.timeSky,
      splash: typeof display.splash === 'boolean' ? display.splash : d.display.splash,
    },
  };
}

// --- A tiny store that React components can subscribe to -----------------------------

function browserStore(): KeyValueStore | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function load(store: KeyValueStore | null): Settings {
  if (!store) return defaultSettings();
  try {
    const raw = store.getItem(SETTINGS_KEY);
    const settings = sanitizeSettings(raw ? JSON.parse(raw) : null);
    return settings;
  } catch {
    return defaultSettings();
  }
}

let current: Settings | null = null;
const listeners = new Set<() => void>();

export function getSettings(): Settings {
  if (!current) current = load(browserStore());
  return current;
}

/** Applies a change and saves it. Returns false if it could not be saved. */
export function updateSettings(change: (s: Settings) => Settings): boolean {
  const next = change(getSettings());
  current = next;
  listeners.forEach((l) => l());
  const store = browserStore();
  if (!store) return false;
  try {
    store.setItem(SETTINGS_KEY, JSON.stringify(next));
    return true;
  } catch {
    return false;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useSettings(): Settings {
  return useSyncExternalStore(subscribe, getSettings, getSettings);
}

/** "Forgot passcode": erases everything Asterism saved in this browser. */
export function eraseAllLocalData() {
  const store = browserStore() as Storage | null;
  if (!store) return;
  try {
    const keys: string[] = [];
    for (let i = 0; i < store.length; i++) {
      const k = store.key(i);
      if (k?.startsWith('my-universe:')) keys.push(k);
    }
    keys.forEach((k) => store.removeItem(k));
  } catch {
    // ignore
  }
  current = null;
}
