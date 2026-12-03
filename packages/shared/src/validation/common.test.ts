import { describe, expect, it } from 'vitest';
import { passwordStrength } from './common';

describe('passwordStrength', () => {
  it('scores length, letters and numbers, case and symbols', () => {
    expect(passwordStrength('')).toBe(0);
    expect(passwordStrength('abc')).toBe(0);
    expect(passwordStrength('abcdefgh')).toBe(1);
    expect(passwordStrength('moment2026')).toBe(2);
    expect(passwordStrength('Moment2026')).toBe(3);
    expect(passwordStrength('Moment2026!')).toBe(4);
  });
});
