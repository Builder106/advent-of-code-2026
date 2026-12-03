import React from 'react';
import { z } from 'zod';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import {
  appliedAt,
  cellRole,
  hotSteps,
  isHot,
  parseGridTrace,
  playbackFrames,
  replayGrid,
} from './trace';
import { LedgerRows, layoutLedger, ledgerItems } from './Ledger';
import { FONT, INK, INK_2, PAPER, RULE, SIGNAL, VISITED } from './look';

const GLYPH_MIN_CELL = 18;

export const AocGridRunSchema = z.object({
  traceJsonl: z.string(),
  day: z.number().int().min(1).max(25),
  language: z.string(),
  part1Ms: z.number().nonnegative().optional(),
  part2Ms: z.number().nonnegative().optional(),
  lines: z.number().int().nonnegative().optional(),
});
export type AocGridRunProps = z.infer<typeof AocGridRunSchema>;

export const AocGridRun: React.FC<AocGridRunProps> = ({
  traceJsonl,
  day,
  language,
  part1Ms,
  part2Ms,
  lines,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const isVertical = height > width;

  const trace = React.useMemo(() => parseGridTrace(traceJsonl), [traceJsonl]);
  const total = trace.steps.length;
  const applied = appliedAt(frame, total);
  const state = replayGrid(trace, applied);
  // Nothing glows during the closing hold, so the last frame is a clean result.
  const playing = frame < playbackFrames(total);
  const hot = hotSteps(total);

  const margin = Math.round(Math.min(width, height) * 0.06);
  const fontSize = Math.round(Math.min(width, height) * 0.032);
  const gapY = Math.round(fontSize * 0.8);
  const innerW = width - margin * 2;

  const ledger = layoutLedger(
    ledgerItems({ day, language, part1Ms, part2Ms, lines }, 'step', applied, total),
    innerW,
    fontSize,
  );
  const ledgerHeight = ledger.height;

  const areaH = height - margin * 2 - ledgerHeight - gapY;
  const cell = Math.floor(Math.min(innerW / trace.width, areaH / trace.height));
  const gridW = cell * trace.width;
  const gridH = cell * trace.height;
  const originX = margin;
  const originY = margin;
  const glyphMode = cell >= GLYPH_MIN_CELL;
  const gap = cell >= 6 ? 1 : 0;

  // Landscape pins the ledger to the bottom edge. Vertical sits it right under
  // the grid and leaves the rest of the frame free for the face camera.
  const ledgerTop = isVertical
    ? originY + gridH + gapY
    : height - margin - ledgerHeight;

  const wallPath: string[] = [];
  const tilePath: string[] = [];
  const hotPath: string[] = [];
  const glyphs: React.ReactNode[] = [];

  for (let y = 0; y < trace.height; y += 1) {
    for (let x = 0; x < trace.width; x += 1) {
      const index = y * trace.width + x;
      const char = state.cells[index];
      const role = cellRole(char);
      if (role === 'none') {
        continue;
      }
      const hotCell = playing && isHot(applied, state.changedAt[index], hot);
      const px = originX + x * cell;
      const py = originY + y * cell;

      if (glyphMode) {
        if (hotCell) {
          hotPath.push(`M${px} ${py}h${cell}v${cell}h${-cell}z`);
        } else if (role === 'wall') {
          wallPath.push(`M${px} ${py}h${cell}v${cell}h${-cell}z`);
        } else if (role === 'mark') {
          tilePath.push(`M${px} ${py}h${cell}v${cell}h${-cell}z`);
        }
        glyphs.push(
          <text
            key={index}
            x={px + cell / 2}
            y={py + cell / 2}
            textAnchor="middle"
            dominantBaseline="central"
            fontFamily={FONT}
            fontSize={Math.round(cell * 0.62)}
            fontWeight={role === 'empty' ? 400 : 700}
            fill={
              hotCell || role === 'wall' ? PAPER : role === 'empty' ? RULE : INK_2
            }
          >
            {char}
          </text>,
        );
      } else if (role !== 'empty') {
        const size = cell - gap;
        const d = `M${px} ${py}h${size}v${size}h${-size}z`;
        if (hotCell) {
          hotPath.push(d);
        } else if (role === 'wall') {
          wallPath.push(d);
        } else {
          tilePath.push(d);
        }
      }
    }
  }

  const lattice: string[] = [];
  if (glyphMode) {
    for (let x = 0; x <= trace.width; x += 1) {
      lattice.push(`M${originX + x * cell} ${originY}v${gridH}`);
    }
    for (let y = 0; y <= trace.height; y += 1) {
      lattice.push(`M${originX} ${originY + y * cell}h${gridW}`);
    }
  }

  return (
    <AbsoluteFill style={{ background: PAPER }}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        {lattice.length > 0 && (
          <path d={lattice.join('')} stroke={RULE} strokeWidth={1} fill="none" />
        )}
        {tilePath.length > 0 && <path d={tilePath.join('')} fill={VISITED} />}
        {wallPath.length > 0 && <path d={wallPath.join('')} fill={INK} />}
        {hotPath.length > 0 && <path d={hotPath.join('')} fill={SIGNAL} />}
        {glyphs}

        <LedgerRows
          layout={ledger}
          margin={margin}
          innerW={innerW}
          top={ledgerTop}
          fontSize={fontSize}
        />
      </svg>
    </AbsoluteFill>
  );
};
