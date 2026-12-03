import { describe, it, expect } from 'vitest';
import {
  COUNTS_DURATION,
  HOLD_FRAMES,
  PAUSE_FRAMES,
  READ_FRAMES,
  SORT_FRAMES,
  addsAt,
  hotAdds,
  maxCount,
  mixSpan,
  parseCountsTrace,
  phaseAt,
  rankSpan,
  sortProgress,
  tally,
  valueSpan,
} from '../counts.js';
import { SYNTHETIC_COUNTS_TINY } from '../synthetic-counts.js';

const header = JSON.stringify({ v: 1, kind: 'counts', lo: 1, hi: 9 });
const add = (value: number) => JSON.stringify({ add: value });
const sortedLine = (sorted: number[], picked: number[]) =>
  JSON.stringify({ sorted, picked });

const trace = (adds: number[], sorted: number[], picked: number[] = []) =>
  [header, ...adds.map(add), sortedLine(sorted, picked)].join('\n');

describe('parseCountsTrace', () => {
  it('parses the made-up fixture', () => {
    const parsed = parseCountsTrace(SYNTHETIC_COUNTS_TINY);
    expect(parsed.adds).toHaveLength(12);
    expect(parsed.sorted).toEqual([1, 2, 8, 7, 5, 3]);
    expect(parsed.picked).toEqual([1, 2, 8]);
    expect(maxCount(parsed)).toBe(4);
  });

  it('accepts a trace with no adds', () => {
    expect(parseCountsTrace(trace([], [])).adds).toEqual([]);
  });

  it('rejects an empty trace', () => {
    expect(() => parseCountsTrace(' \n')).toThrow('trace is empty');
  });

  it('rejects a trace with no sorted line', () => {
    expect(() => parseCountsTrace(header)).toThrow('trace has no sorted line');
  });

  it('rejects a line that is not JSON', () => {
    expect(() => parseCountsTrace(`${header}\noops\n${sortedLine([], [])}`)).toThrow(
      'line 2 is not valid JSON',
    );
  });

  it('rejects an empty range', () => {
    const bad = JSON.stringify({ v: 1, kind: 'counts', lo: 5, hi: 4 });
    expect(() => parseCountsTrace(`${bad}\n${sortedLine([], [])}`)).toThrow(
      'trace range is empty',
    );
  });

  it('rejects an add outside the range', () => {
    expect(() => parseCountsTrace(trace([10], [10]))).toThrow('outside the range');
  });

  it('rejects a sorted line that leaves a value out', () => {
    expect(() => parseCountsTrace(trace([1, 2], [1]))).toThrow(
      'does not list each value once',
    );
  });

  it('rejects a sorted line that repeats a value', () => {
    expect(() => parseCountsTrace(trace([1, 2], [1, 1]))).toThrow(
      'does not list each value once',
    );
  });

  it('rejects a sorted line with a value that was never added', () => {
    expect(() => parseCountsTrace(trace([1, 2], [1, 3]))).toThrow('never added');
  });

  it('rejects a sorted line out of count order', () => {
    expect(() => parseCountsTrace(trace([2, 2, 1], [2, 1]))).toThrow(
      '(count, value) order',
    );
  });

  it('rejects a tie that is not in value order', () => {
    expect(() => parseCountsTrace(trace([1, 2], [2, 1]))).toThrow(
      '(count, value) order',
    );
  });

  it('rejects a picked value that was never added', () => {
    expect(() => parseCountsTrace(trace([1], [1], [4]))).toThrow('never added');
  });
});

describe('tally', () => {
  it('counts the first adds only', () => {
    const { counts } = tally([3, 5, 3, 3], 3);
    expect(counts.get(3)).toBe(2);
    expect(counts.get(5)).toBe(1);
  });

  it('marks the newest ticks with their place in the column', () => {
    const { hot } = tally([3, 5, 3, 3], 4, 2);
    expect(hot).toEqual([
      [3, 1],
      [3, 2],
    ]);
  });

  it('marks nothing when hot is zero', () => {
    expect(tally([3, 5], 2).hot).toEqual([]);
  });

  it('does not run past the adds', () => {
    expect(tally([3], 50).counts.get(3)).toBe(1);
  });
});

describe('timeline', () => {
  it('adds up to the composition length', () => {
    expect(COUNTS_DURATION).toBe(READ_FRAMES + PAUSE_FRAMES + SORT_FRAMES + HOLD_FRAMES);
  });

  it('walks the phases in order', () => {
    expect(phaseAt(0)).toBe('read');
    expect(phaseAt(READ_FRAMES - 1)).toBe('read');
    expect(phaseAt(READ_FRAMES)).toBe('pause');
    expect(phaseAt(READ_FRAMES + PAUSE_FRAMES)).toBe('sort');
    expect(phaseAt(READ_FRAMES + PAUSE_FRAMES + SORT_FRAMES)).toBe('hold');
  });

  it('reads linearly and finishes every add', () => {
    expect(addsAt(0, 1000)).toBe(0);
    expect(addsAt(READ_FRAMES / 2, 1000)).toBe(500);
    expect(addsAt(READ_FRAMES, 1000)).toBe(1000);
    expect(addsAt(COUNTS_DURATION, 1000)).toBe(1000);
  });

  it('keeps at least one add hot', () => {
    expect(hotAdds(1)).toBe(1);
    expect(hotAdds(3000)).toBe(60);
  });

  it('holds the sort at 0 before it starts and 1 after it ends', () => {
    const start = READ_FRAMES + PAUSE_FRAMES;
    expect(sortProgress(start - 1)).toBe(0);
    expect(sortProgress(start)).toBe(0);
    expect(sortProgress(start + SORT_FRAMES / 2)).toBeCloseTo(0.5);
    expect(sortProgress(start + SORT_FRAMES)).toBe(1);
    expect(sortProgress(COUNTS_DURATION)).toBe(1);
  });
});

describe('column layout', () => {
  it('puts the lowest value at the left edge and the highest at the right', () => {
    const first = valueSpan(100, 100, 999, 50, 900);
    const last = valueSpan(999, 100, 999, 50, 900);
    expect(first.x).toBe(50);
    expect(last.x + last.w).toBeCloseTo(950);
  });

  it('gives every rank an equal share that fills the width', () => {
    const first = rankSpan(0, 4, 10, 400);
    const last = rankSpan(3, 4, 10, 400);
    expect(first).toEqual({ x: 10, w: 100 });
    expect(last.x + last.w).toBe(410);
  });

  it('moves linearly between two layouts', () => {
    const from = { x: 0, w: 2 };
    const to = { x: 100, w: 4 };
    expect(mixSpan(from, to, 0)).toEqual(from);
    expect(mixSpan(from, to, 0.5)).toEqual({ x: 50, w: 3 });
    expect(mixSpan(from, to, 1)).toEqual(to);
  });
});
