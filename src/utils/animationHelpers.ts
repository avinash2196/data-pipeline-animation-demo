/**
 * animationHelpers.ts
 *
 * Pure utility functions for driving timeline-based animations.
 *
 * These helpers form the mathematical backbone of the pipeline animation:
 * - `clamp01` ensures progress values stay in [0, 1]
 * - `mapWindow` maps a global timeline position into a [0, 1] sub-window
 * - `easeInOutQuad` applies an easing curve so motion looks natural
 *
 * Keeping these as pure functions (no side-effects, no DOM access) makes
 * them trivially unit-testable and easy to compose.
 *
 * Design note: Using a single global timeline value `t ∈ [0, 1]` and
 * projecting sub-windows from it (rather than multiple independent timers)
 * guarantees that all animated elements stay in sync and are easy to reason
 * about as a whole.
 */

/**
 * Clamps a number to the [0, 1] range.
 *
 * @param n - Any real number.
 * @returns A value in [0, 1].
 *
 * Learning note: This is the standard "saturate" operation in graphics
 * shaders. It prevents progress values from going out-of-bounds when
 * arithmetic accumulation introduces small floating-point errors.
 */
export const clamp01 = (n: number): number => Math.min(1, Math.max(0, n));

/**
 * Maps a global timeline position `t` into a normalised [0, 1] value
 * for a sub-window defined by `[a, b]`.
 *
 * @param t - Global timeline position in [0, 1].
 * @param a - Start of the sub-window (inclusive).
 * @param b - End of the sub-window (inclusive).
 * @returns 0 before `a`, 1 after `b`, linear interpolation in between.
 *
 * Example: `mapWindow(0.3, 0.2, 0.5)` → `(0.3 - 0.2) / (0.5 - 0.2)` ≈ 0.33
 *
 * Design note: This is equivalent to an HLSL / GLSL `smoothstep` without
 * the curve — just a linear remap. Apply `easeInOutQuad` on top to add
 * acceleration and deceleration.
 */
export const mapWindow = (t: number, a: number, b: number): number => {
  if (t <= a) return 0;
  if (t >= b) return 1;
  return (t - a) / (b - a);
};

/**
 * Applies a quadratic ease-in-out curve to a linear [0, 1] value.
 *
 * @param t - A linear progress value in [0, 1].
 * @returns An eased value in [0, 1] that accelerates then decelerates.
 *
 * Learning note: The piecewise formula `2t²` (accelerate) / `1 - (-2t+2)²/2`
 * (decelerate) produces a smooth S-curve that makes motion feel natural
 * rather than mechanical. This is the CSS `ease-in-out` equivalent.
 */
export const easeInOutQuad = (t: number): number =>
  t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
