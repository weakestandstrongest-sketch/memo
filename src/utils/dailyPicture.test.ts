import { describe, expect, it } from 'vitest';
import { pictureOfDay } from './dailyPicture';

const days = (n: number) => Array.from({ length: n }, (_, i) => pictureOfDay(new Date(2026, 11, 28 + i), 5));

describe('pictureOfDay', () => {
  it('stays the same all day and changes at local midnight', () => {
    expect(pictureOfDay(new Date(2026, 11, 28, 0, 0), 5)).toBe(pictureOfDay(new Date(2026, 11, 28, 23, 59), 5));
    expect(pictureOfDay(new Date(2026, 11, 28, 23, 59), 5)).not.toBe(pictureOfDay(new Date(2026, 11, 29, 0, 0), 5));
  });

  it('never shows the same picture two days running', () => {
    const list = days(3000);
    expect(list.every((p, i) => i === 0 || p !== list[i - 1])).toBe(true);
  });

  it('shows all five equally often, in an order that varies', () => {
    const list = days(3000);
    for (let p = 0; p < 5; p++) {
      const times = list.filter((x) => x === p).length;
      expect(times).toBeGreaterThanOrEqual(599);
      expect(times).toBeLessThanOrEqual(601);
    }
    const rounds = new Set(Array.from({ length: 600 }, (_, i) => list.slice(i * 5, i * 5 + 5).join('')));
    expect(rounds.size).toBeGreaterThan(80);
  });
});
