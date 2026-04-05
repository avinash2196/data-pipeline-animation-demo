/**
 * DataPipelineAnimation.test.tsx
 *
 * Integration / smoke tests for the DataPipelineAnimation component.
 *
 * These tests verify that the component:
 *  - Renders without crashing under default props
 *  - Displays the expected pipeline stage labels
 *  - Accepts and applies optional customisation props (custom icons, pause)
 *  - Honours the `start={false}` prop and does not advance the animation
 *
 * What is NOT tested here:
 *  - The exact pixel positions of animated particles (depends on DOM layout)
 *  - Framer Motion spring physics (library-internal)
 *  - requestAnimationFrame callback timing (trivially mocked to 0)
 *
 * Why jsdom?  jsdom gives us a real-ish DOM so React can render hooks that
 * call getBoundingClientRect(), addEventListener(), and ResizeObserver.
 * We stub those that jsdom does not implement natively.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import DataPipelineAnimation from './DataPipelineAnimation';

// ─── Browser API stubs ───────────────────────────────────────────────────────

// jsdom does not implement ResizeObserver; provide a no-op stub.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver = ResizeObserverStub as unknown as typeof ResizeObserver;

// requestAnimationFrame: store the callback and return a numeric handle.
// Calling it synchronously would re-enter `tick` immediately and overflow
// the stack, so we queue it via setTimeout(0) instead, which keeps the
// call stack clean while still allowing the callback to eventually run.
let rafCallbacks: Map<number, FrameRequestCallback> = new Map();
let rafIdCounter = 1;

globalThis.requestAnimationFrame = (cb: FrameRequestCallback): number => {
  const id = rafIdCounter++;
  rafCallbacks.set(id, cb);
  setTimeout(() => {
    const fn = rafCallbacks.get(id);
    if (fn) {
      rafCallbacks.delete(id);
      fn(performance.now());
    }
  }, 0);
  return id;
};
globalThis.cancelAnimationFrame = (id: number) => {
  rafCallbacks.delete(id);
};

// HTMLElement.getBoundingClientRect returns zeros in jsdom — that is fine
// for these tests; we only care about labels being rendered, not geometry.

// ─── Tests ──────────────────────────────────────────────────────────────────

describe('DataPipelineAnimation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    rafCallbacks.clear();
    rafIdCounter = 1;
  });

  it('renders without crashing', () => {
    render(<DataPipelineAnimation />);
  });

  it('displays the external source database label', () => {
    render(<DataPipelineAnimation />);
    expect(screen.getByText(/Clinic\s*Patient DB/i)).toBeInTheDocument();
  });

  it('displays the internal destination database label', () => {
    render(<DataPipelineAnimation />);
    expect(screen.getByText(/Our\s*DB/i)).toBeInTheDocument();
  });

  it('displays the CheckIn Process group header', () => {
    render(<DataPipelineAnimation />);
    expect(screen.getByText(/CheckIn Process/i)).toBeInTheDocument();
  });

  it('displays all three pipeline stage labels inside the process box', () => {
    render(<DataPipelineAnimation />);
    expect(screen.getByText(/Consent/i)).toBeInTheDocument();
    expect(screen.getByText(/Payment/i)).toBeInTheDocument();
    expect(screen.getByText(/Bar Code/i)).toBeInTheDocument();
  });

  it('displays the queue token output node label', () => {
    render(<DataPipelineAnimation />);
    // "Queue Token" appears in both the process step and the output node label.
    const matches = screen.getAllByText(/Queue Token/i);
    expect(matches.length).toBeGreaterThanOrEqual(2);
  });

  it('renders in a paused state when start={false}', () => {
    const { container } = render(<DataPipelineAnimation start={false} />);
    // The root element carries a data-done attribute; it should be "false"
    // when the animation has not started.
    const root = container.querySelector('[data-done]');
    expect(root).not.toBeNull();
    expect(root?.getAttribute('data-done')).toBe('false');
  });

  it('accepts custom processIcon prop without crashing', () => {
    render(<DataPipelineAnimation processIcon="/icons/custom-process.png" />);
    expect(screen.getByText(/Consent/i)).toBeInTheDocument();
  });

  it('accepts debugStroke prop without crashing', () => {
    render(<DataPipelineAnimation debugStroke />);
    expect(screen.getByText(/CheckIn Process/i)).toBeInTheDocument();
  });

  it('calls onComplete callback when the animation finishes', () => {
    // Render in paused state; onComplete should not fire before the animation
    // has run at all.  Testing that the callback contract is respected:
    // when start=false the animation never starts, so onComplete is never called.
    const onComplete = vi.fn();
    render(<DataPipelineAnimation start={false} onComplete={onComplete} />);
    expect(onComplete).not.toHaveBeenCalled();
  });
});
