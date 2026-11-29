import { describe, it, expect } from 'vitest';
import {
  HOLD_FRAMES,
  MAX_PLAYBACK_FRAMES,
  MIN_PLAYBACK_FRAMES,
  appliedAt,
  cellRole,
  durationFor,
  hotSteps,
  isHot,
  parseGridTrace,
  playbackFrames,
  replayGrid,
} from '../trace.js';
import {
  SYNTHETIC_FLOOD_FILL_LARGE,
  SYNTHETIC_FLOOD_FILL_SMALL,
} from '../synthetic-flood-fill.js';

const header = (extra: object = {}) =>
  JSON.stringify({
    v: 1,
    kind: 'grid',
    width: 3,
    height: 2,
    rows: ['#..', '...'],
    ...extra,
  });

const sample = [
  header(),
  JSON.stringify({ set: [[1, 0, 'o']] }),
  JSON.stringify({ set: [[2, 0, 'o'], [1, 1, 'o']] }),
].join('\n');

describe('parseGridTrace', () => {
  it('parses a header and its steps', () => {
    const trace = parseGridTrace(sample);
    expect(trace.width).toBe(3);
    expect(trace.height).toBe(2);
    expect(trace.rows).toEqual(['#..', '...']);
    expect(trace.steps).toEqual([[[1, 0, 'o']], [[2, 0, 'o'], [1, 1, 'o']]]);
  });

  it('ignores blank lines', () => {
    expect(parseGridTrace(`\n${header()}\n\n`).steps).toEqual([]);
  });

  it('rejects an empty trace', () => {
    expect(() => parseGridTrace('  \n')).toThrow('trace is empty');
  });

  it('rejects a header that is not JSON', () => {
    expect(() => parseGridTrace('not json')).toThrow('line 1 is not valid JSON');
  });

  it('rejects a step that is not JSON', () => {
    expect(() => parseGridTrace(`${header()}\noops`)).toThrow(
      'line 2 is not valid JSON',
    );
  });

  it('rejects an unknown version or kind', () => {
    expect(() => parseGridTrace(header({ v: 2 }))).toThrow();
    expect(() => parseGridTrace(header({ kind: 'graph' }))).toThrow();
  });

  it('rejects rows that do not match the height', () => {
    expect(() => parseGridTrace(header({ height: 3 }))).toThrow(
      'rows do not match height',
    );
  });

  it('rejects rows that do not match the width', () => {
    expect(() => parseGridTrace(header({ rows: ['#..', '..'] }))).toThrow(
      'rows do not match width',
    );
  });

  it('rejects a malformed step', () => {
    expect(() =>
      parseGridTrace(`${header()}\n${JSON.stringify({ set: [[0, 0, 'ab']] })}`),
    ).toThrow();
  });

  it('rejects a write past the right edge', () => {
    expect(() =>
      parseGridTrace(`${header()}\n${JSON.stringify({ set: [[3, 0, 'o']] })}`),
    ).toThrow('outside the grid');
  });

  it('rejects a write past the bottom edge', () => {
    expect(() =>
      parseGridTrace(`${header()}\n${JSON.stringify({ set: [[0, 2, 'o']] })}`),
    ).toThrow('outside the grid');
  });
});

describe('replayGrid', () => {
  const trace = parseGridTrace(sample);

  it('returns the starting state at step zero', () => {
    const state = replayGrid(trace, 0);
    expect(state.cells.join('')).toBe('#.....');
    expect(state.changedAt).toEqual([-1, -1, -1, -1, -1, -1]);
  });

  it('applies steps in order and records when each cell changed', () => {
    const state = replayGrid(trace, 2);
    expect(state.cells.join('')).toBe('#oo.o.');
    expect(state.changedAt).toEqual([-1, 0, 1, -1, 1, -1]);
  });

  it('stops at the last step when asked for more', () => {
    expect(replayGrid(trace, 99).cells.join('')).toBe('#oo.o.');
  });
});

describe('playback timing', () => {
  it('clamps playback length between the minimum and maximum', () => {
    expect(playbackFrames(0)).toBe(MIN_PLAYBACK_FRAMES);
    expect(playbackFrames(300)).toBe(300);
    expect(playbackFrames(99999)).toBe(MAX_PLAYBACK_FRAMES);
  });

  it('adds a hold at the end', () => {
    expect(durationFor(300)).toBe(300 + HOLD_FRAMES);
  });

  it('starts at zero, ends at the total, and never goes past it', () => {
    expect(appliedAt(-5, 300)).toBe(0);
    expect(appliedAt(0, 300)).toBe(0);
    expect(appliedAt(150, 300)).toBe(150);
    expect(appliedAt(300, 300)).toBe(300);
    expect(appliedAt(5000, 300)).toBe(300);
    expect(appliedAt(10, 0)).toBe(0);
  });

  it('plays long traces several steps per frame', () => {
    expect(appliedAt(300, 1200)).toBe(600);
  });

  it('keeps cells highlighted for at least one step', () => {
    expect(hotSteps(0)).toBe(1);
    expect(hotSteps(120)).toBe(6);
    expect(hotSteps(1200)).toBe(12);
  });

  it('marks only recently changed cells as hot', () => {
    expect(isHot(5, -1, 3)).toBe(false);
    expect(isHot(5, 4, 3)).toBe(true);
    expect(isHot(5, 2, 3)).toBe(true);
    expect(isHot(5, 1, 3)).toBe(false);
  });
});

describe('cellRole', () => {
  it('sorts characters into roles', () => {
    expect(cellRole(' ')).toBe('none');
    expect(cellRole('.')).toBe('empty');
    expect(cellRole('#')).toBe('wall');
    expect(cellRole('o')).toBe('mark');
  });
});

describe('synthetic layout fixtures', () => {
  it('parse as valid traces with at least one step', () => {
    expect(parseGridTrace(SYNTHETIC_FLOOD_FILL_SMALL).steps.length).toBeGreaterThan(1);
    expect(parseGridTrace(SYNTHETIC_FLOOD_FILL_LARGE).steps.length).toBeGreaterThan(1);
  });
});
