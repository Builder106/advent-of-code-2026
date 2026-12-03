import { z } from 'zod';

/**
 * Counts trace format, version 1 (JSON Lines), for puzzles that tally how
 * often each number shows up and then sort by that tally.
 *
 * Line 1 is the header with the range the values can take:
 *   {"v":1,"kind":"counts","lo":100,"hi":999}
 *
 * Then one line per number the program reads, in the order it reads them:
 *   {"add":412}
 *
 * The last line is what the program ended up with after sorting: every
 * distinct value ordered by (count, value), and the values it used:
 *   {"sorted":[412,977,...],"picked":[412,977,611]}
 *
 * The renderer draws only what the program wrote. It never sorts for itself.
 */

const HeaderSchema = z.object({
  v: z.literal(1),
  kind: z.literal('counts'),
  lo: z.number().int(),
  hi: z.number().int(),
});
const AddSchema = z.object({ add: z.number().int() });
const SortedSchema = z.object({
  sorted: z.array(z.number().int()),
  picked: z.array(z.number().int()),
});

export interface CountsTrace {
  lo: number;
  hi: number;
  adds: number[];
  sorted: number[];
  picked: number[];
}

function parseLine(line: string, lineNumber: number): unknown {
  try {
    return JSON.parse(line);
  } catch {
    throw new Error(`trace line ${lineNumber} is not valid JSON`);
  }
}

export function parseCountsTrace(text: string): CountsTrace {
  const lines = text.split('\n').filter((line) => line.trim() !== '');
  if (lines.length === 0) {
    throw new Error('trace is empty');
  }
  const header = HeaderSchema.parse(parseLine(lines[0], 1));
  if (header.hi < header.lo) {
    throw new Error('trace range is empty');
  }
  if (lines.length < 2) {
    throw new Error('trace has no sorted line');
  }
  const adds: number[] = [];
  for (let i = 1; i < lines.length - 1; i += 1) {
    const { add } = AddSchema.parse(parseLine(lines[i], i + 1));
    if (add < header.lo || add > header.hi) {
      throw new Error(`trace line ${i + 1} is outside the range`);
    }
    adds.push(add);
  }
  const { sorted, picked } = SortedSchema.parse(
    parseLine(lines[lines.length - 1], lines.length),
  );

  const counts = tally(adds, adds.length).counts;
  if (sorted.length !== counts.size || new Set(sorted).size !== sorted.length) {
    throw new Error('sorted line does not list each value once');
  }
  for (let i = 0; i < sorted.length; i += 1) {
    if (!counts.has(sorted[i])) {
      throw new Error('sorted line has a value that was never added');
    }
    if (i > 0) {
      const a = sorted[i - 1];
      const b = sorted[i];
      const ca = counts.get(a) ?? 0;
      const cb = counts.get(b) ?? 0;
      if (ca > cb || (ca === cb && a > b)) {
        throw new Error('sorted line is not in (count, value) order');
      }
    }
  }
  if (picked.some((value) => !counts.has(value))) {
    throw new Error('picked value was never added');
  }
  return { lo: header.lo, hi: header.hi, adds, sorted, picked };
}

export interface Tally {
  counts: Map<number, number>;
  /** The last few adds as [value, index of that tick within its column]. */
  hot: Array<[number, number]>;
}

/** Counts after the first `applied` adds, plus the ticks that are new. */
export function tally(adds: number[], applied: number, hot = 0): Tally {
  const counts = new Map<number, number>();
  const recent: Array<[number, number]> = [];
  const end = Math.min(applied, adds.length);
  for (let i = 0; i < end; i += 1) {
    const value = adds[i];
    const tick = counts.get(value) ?? 0;
    counts.set(value, tick + 1);
    if (end - 1 - i < hot) {
      recent.push([value, tick]);
    }
  }
  return { counts, hot: recent };
}

export function maxCount(trace: CountsTrace): number {
  let best = 0;
  for (const count of tally(trace.adds, trace.adds.length).counts.values()) {
    best = Math.max(best, count);
  }
  return best;
}

// Timeline, in frames at 30 fps: read every line, hold the full chart so it can
// be seen, slide the columns into sorted order, then hold the result.
export const READ_FRAMES = 300;
export const PAUSE_FRAMES = 30;
export const SORT_FRAMES = 90;
export const HOLD_FRAMES = 90;
export const COUNTS_DURATION = READ_FRAMES + PAUSE_FRAMES + SORT_FRAMES + HOLD_FRAMES;

export type CountsPhase = 'read' | 'pause' | 'sort' | 'hold';

export function phaseAt(frame: number): CountsPhase {
  if (frame < READ_FRAMES) {
    return 'read';
  }
  if (frame < READ_FRAMES + PAUSE_FRAMES) {
    return 'pause';
  }
  if (frame < READ_FRAMES + PAUSE_FRAMES + SORT_FRAMES) {
    return 'sort';
  }
  return 'hold';
}

/** How many adds are drawn at a frame. Linear, no easing. */
export function addsAt(frame: number, total: number): number {
  return Math.min(total, Math.floor((Math.max(0, frame) / READ_FRAMES) * total));
}

/** How many adds stay red after they land, about this many frames of reading. */
export function hotAdds(total: number): number {
  return Math.max(1, Math.round((total / READ_FRAMES) * 6));
}

/** 0 while columns sit at their values, 1 once they sit in sorted order. */
export function sortProgress(frame: number): number {
  const start = READ_FRAMES + PAUSE_FRAMES;
  return Math.min(1, Math.max(0, (frame - start) / SORT_FRAMES));
}

export interface Span {
  x: number;
  w: number;
}

/** Column for a value when columns sit at their values on the number line. */
export function valueSpan(
  value: number,
  lo: number,
  hi: number,
  x0: number,
  width: number,
): Span {
  const slot = width / (hi - lo + 1);
  return { x: x0 + (value - lo) * slot, w: slot };
}

/** Column for a rank when every distinct value gets an equal share of width. */
export function rankSpan(rank: number, n: number, x0: number, width: number): Span {
  const slot = width / n;
  return { x: x0 + rank * slot, w: slot };
}

export function mixSpan(from: Span, to: Span, t: number): Span {
  return { x: from.x + (to.x - from.x) * t, w: from.w + (to.w - from.w) * t };
}
