import { z } from 'zod';

/**
 * Grid trace format, version 1 (JSON Lines).
 *
 * Line 1 is the header and holds the starting state:
 *   {"v":1,"kind":"grid","width":4,"height":2,"rows":["#...","...."]}
 *
 * Every later line is one step, a list of [x, y, char] changes:
 *   {"set":[[1,0,"o"],[2,0,"o"]]}
 *
 * A solution writes this file when a flag is set. The renderer replays it, so
 * nothing on screen exists unless the program produced it.
 */

const CellSchema = z.tuple([
  z.number().int().min(0),
  z.number().int().min(0),
  z.string().length(1),
]);

const HeaderSchema = z.object({
  v: z.literal(1),
  kind: z.literal('grid'),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  rows: z.array(z.string()),
});

const StepSchema = z.object({ set: z.array(CellSchema) });

export type Cell = z.infer<typeof CellSchema>;

export interface GridTrace {
  width: number;
  height: number;
  rows: string[];
  steps: Cell[][];
}

export const MIN_PLAYBACK_FRAMES = 120;
export const MAX_PLAYBACK_FRAMES = 600;
export const HOLD_FRAMES = 60;
const HOT_FRAMES = 6;

function parseLine(line: string, lineNumber: number): unknown {
  try {
    return JSON.parse(line);
  } catch {
    throw new Error(`trace line ${lineNumber} is not valid JSON`);
  }
}

export function parseGridTrace(text: string): GridTrace {
  const lines = text.split('\n').filter((line) => line.trim() !== '');
  if (lines.length === 0) {
    throw new Error('trace is empty');
  }
  const header = HeaderSchema.parse(parseLine(lines[0], 1));
  if (header.rows.length !== header.height) {
    throw new Error('trace rows do not match height');
  }
  if (header.rows.some((row) => row.length !== header.width)) {
    throw new Error('trace rows do not match width');
  }
  const steps: Cell[][] = [];
  for (let i = 1; i < lines.length; i += 1) {
    const step = StepSchema.parse(parseLine(lines[i], i + 1));
    for (const [x, y] of step.set) {
      if (x >= header.width || y >= header.height) {
        throw new Error(`trace line ${i + 1} writes outside the grid`);
      }
    }
    steps.push(step.set);
  }
  return {
    width: header.width,
    height: header.height,
    rows: header.rows,
    steps,
  };
}

export interface GridState {
  /** Row-major characters, length width * height. */
  cells: string[];
  /** Index of the step that last changed each cell, or -1 if never. */
  changedAt: number[];
}

/** State of the grid after the first `applied` steps. */
export function replayGrid(trace: GridTrace, applied: number): GridState {
  const cells = trace.rows.flatMap((row) => row.split(''));
  const changedAt = cells.map(() => -1);
  const count = Math.min(applied, trace.steps.length);
  for (let i = 0; i < count; i += 1) {
    for (const [x, y, char] of trace.steps[i]) {
      const index = y * trace.width + x;
      cells[index] = char;
      changedAt[index] = i;
    }
  }
  return { cells, changedAt };
}

/** Frames spent replaying, before the final hold. */
export function playbackFrames(totalSteps: number): number {
  return Math.min(MAX_PLAYBACK_FRAMES, Math.max(MIN_PLAYBACK_FRAMES, totalSteps));
}

export function durationFor(totalSteps: number): number {
  return playbackFrames(totalSteps) + HOLD_FRAMES;
}

/** How many steps have been applied at a given frame. Linear, no easing. */
export function appliedAt(frame: number, totalSteps: number): number {
  const frames = playbackFrames(totalSteps);
  return Math.min(totalSteps, Math.floor((Math.max(0, frame) / frames) * totalSteps));
}

/** A cell stays highlighted for about this many steps after it changes. */
export function hotSteps(totalSteps: number): number {
  return Math.max(1, Math.round((totalSteps / playbackFrames(totalSteps)) * HOT_FRAMES));
}

export function isHot(applied: number, changedAt: number, hot: number): boolean {
  return changedAt >= 0 && applied - 1 - changedAt < hot;
}

export type CellRole = 'none' | 'empty' | 'wall' | 'mark';

export function cellRole(char: string): CellRole {
  if (char === ' ') {
    return 'none';
  }
  if (char === '.') {
    return 'empty';
  }
  if (char === '#') {
    return 'wall';
  }
  return 'mark';
}
