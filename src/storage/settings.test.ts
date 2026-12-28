import { describe, expect, it } from 'vitest';
import { defaultSettings, sanitizeSettings } from './settings';

describe('sanitizeSettings', () => {
  it('falls back to defaults for garbage', () => {
    expect(sanitizeSettings('nope')).toEqual(defaultSettings());
    expect(sanitizeSettings({ lock: { autoLockMinutes: 7 } }).lock.autoLockMinutes).toBe(5);
  });

  it('drops the old backup reminder settings and keeps the rest', () => {
    const s = sanitizeSettings({ backup: { intervalDays: 7 }, display: { splash: false } });
    expect(s).not.toHaveProperty('backup');
    expect(s.display.splash).toBe(false);
  });

  it('never leaves the lock "on" without a usable passcode', () => {
    const s = sanitizeSettings({ lock: { enabled: true, hash: 'short', salt: '', length: 4 } });
    expect(s.lock.enabled).toBe(false);
    const ok = sanitizeSettings({ lock: { enabled: true, hash: 'a'.repeat(64), salt: 'x', length: 6, autoLockMinutes: 1 } });
    expect(ok.lock).toMatchObject({ enabled: true, length: 6, autoLockMinutes: 1 });
  });
});
