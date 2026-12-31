import { describe, expect, it } from 'vitest';
import { createDoubleEscDetector } from './quickExit';

const press = (at: number, extra: { repeat?: boolean; dismisses?: boolean } = {}) => ({
  at,
  repeat: false,
  dismisses: false,
  ...extra,
});

describe('createDoubleEscDetector', () => {
  it('exits on two quick presses', () => {
    const onEsc = createDoubleEscDetector();
    expect(onEsc(press(1000))).toBe(false);
    expect(onEsc(press(1200))).toBe(true);
  });

  it('ignores two slow presses', () => {
    const onEsc = createDoubleEscDetector();
    expect(onEsc(press(1000))).toBe(false);
    expect(onEsc(press(2000))).toBe(false);
  });

  it('does not count a press that closes a dialog', () => {
    const onEsc = createDoubleEscDetector();
    expect(onEsc(press(1000, { dismisses: true }))).toBe(false);
    expect(onEsc(press(1150))).toBe(false);
    // Continued rapid pressing still gets the person out.
    expect(onEsc(press(1300))).toBe(true);
  });

  it('forgets an earlier press once Esc closes something', () => {
    const onEsc = createDoubleEscDetector();
    expect(onEsc(press(1000))).toBe(false);
    expect(onEsc(press(1100, { dismisses: true }))).toBe(false);
    expect(onEsc(press(1200))).toBe(false);
  });

  it('ignores key repeat from holding Esc', () => {
    const onEsc = createDoubleEscDetector();
    expect(onEsc(press(1000))).toBe(false);
    expect(onEsc(press(1050, { repeat: true }))).toBe(false);
    expect(onEsc(press(1100, { repeat: true }))).toBe(false);
  });
});
