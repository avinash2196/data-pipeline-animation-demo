/**
 * animationHelpers.test.ts
 *
 * Unit tests for the pure animation utility functions.
 *
 * These tests verify the mathematical correctness and boundary behaviour
 * of clamp01, mapWindow, and easeInOutQuad — the three functions that
 * drive the entire pipeline animation timeline.
 *
 * Because all three functions are pure (no side effects, no DOM), tests
 * are fast, deterministic, and require no mocking.
 */

import { describe, it, expect } from 'vitest';
import { clamp01, mapWindow, easeInOutQuad } from './animationHelpers';

// ─── clamp01 ─────────────────────────────────────────────────────────────────

describe('clamp01', () => {
  it('returns 0 for values below 0', () => {
    expect(clamp01(-1)).toBe(0);
    expect(clamp01(-999)).toBe(0);
  });

  it('returns 1 for values above 1', () => {
    expect(clamp01(2)).toBe(1);
    expect(clamp01(999)).toBe(1);
  });

  it('passes through values already in [0, 1]', () => {
    expect(clamp01(0)).toBe(0);
    expect(clamp01(0.5)).toBe(0.5);
    expect(clamp01(1)).toBe(1);
  });
});

// ─── mapWindow ───────────────────────────────────────────────────────────────

describe('mapWindow', () => {
  it('returns 0 when t is before the window start', () => {
    expect(mapWindow(0.1, 0.2, 0.8)).toBe(0);
    expect(mapWindow(0, 0.2, 0.8)).toBe(0);
  });

  it('returns 1 when t is at or past the window end', () => {
    expect(mapWindow(0.8, 0.2, 0.8)).toBe(1);
    expect(mapWindow(1.0, 0.2, 0.8)).toBe(1);
  });

  it('returns 0.5 at the midpoint of the window', () => {
    expect(mapWindow(0.5, 0.2, 0.8)).toBeCloseTo(0.5);
  });

  it('returns the correct linear value inside the window', () => {
    // Window [0.2, 0.6]: t=0.3 → (0.3-0.2)/(0.6-0.2) = 0.25
    expect(mapWindow(0.3, 0.2, 0.6)).toBeCloseTo(0.25);
  });

  it('handles a zero-width window without division-by-zero crash', () => {
    // When a === b, the `t <= a` guard fires first (0.5 <= 0.5 is true)
    // so the function returns 0 rather than dividing by zero.
    // The important property is that it does NOT throw or return NaN.
    expect(mapWindow(0.5, 0.5, 0.5)).toBe(0);
  });
});

// ─── easeInOutQuad ───────────────────────────────────────────────────────────

describe('easeInOutQuad', () => {
  it('returns 0 at t=0', () => {
    expect(easeInOutQuad(0)).toBe(0);
  });

  it('returns 1 at t=1', () => {
    expect(easeInOutQuad(1)).toBe(1);
  });

  it('returns 0.5 at t=0.5 (symmetry point)', () => {
    // Both branches of the piecewise formula must agree at t=0.5.
    expect(easeInOutQuad(0.5)).toBeCloseTo(0.5);
  });

  it('output is less than input for t in (0, 0.5) — slow start', () => {
    // Ease-in means initial acceleration, so output lags behind the linear value.
    expect(easeInOutQuad(0.25)).toBeLessThan(0.25);
  });

  it('output is greater than input for t in (0.5, 1) — fast mid', () => {
    // Ease-out means the curve has already built speed, so output leads.
    expect(easeInOutQuad(0.75)).toBeGreaterThan(0.75);
  });

  it('is monotonically non-decreasing (no backtracking)', () => {
    const samples = Array.from({ length: 101 }, (_, i) => easeInOutQuad(i / 100));
    for (let i = 1; i < samples.length; i++) {
      expect(samples[i]).toBeGreaterThanOrEqual(samples[i - 1]);
    }
  });
});
