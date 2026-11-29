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

// Flat print look: cool grey paper, one ink, one signal color. No gradients,
// no glow, no rounded cards. Text colors keep AA contrast on the paper.
const PAPER = '#E6E9E8';
const INK = '#14171A';
const INK_2 = '#4A4F57';
const VISITED = '#B9C0C4';
const RULE = '#CBD0D3';
const SIGNAL = '#D9381E';

const FONT = "'Atkinson Hyperlegible Mono', monospace";
const CHAR_WIDTH_EM = 0.64;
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

function formatMs(value: number | undefined): string {
  if (value === undefined) {
    return '--';
  }
  return value < 100 ? `${value.toFixed(1)} ms` : `${Math.round(value)} ms`;
}

interface LedgerItem {
  label: string;
  value: string;
  /** Longest value this item will show, used to reserve space. */
  widest: string;
}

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
  const charW = fontSize * CHAR_WIDTH_EM;
  const lineH = Math.round(fontSize * 1.9);
  const gapY = Math.round(fontSize * 0.8);
  const innerW = width - margin * 2;

  const stepValue = `${applied}/${total}`;
  const items: LedgerItem[] = [
    { label: 'day', value: String(day).padStart(2, '0'), widest: '00' },
    { label: 'lang', value: language, widest: language },
    { label: 'p1', value: formatMs(part1Ms), widest: formatMs(part1Ms) },
    { label: 'p2', value: formatMs(part2Ms), widest: formatMs(part2Ms) },
    {
      label: 'lines',
      value: lines === undefined ? '--' : String(lines),
      widest: lines === undefined ? '--' : String(lines),
    },
    { label: 'step', value: stepValue, widest: `${total}/${total}` },
  ];
  let cursor = 0;
  let row = 0;
  const placed = items.map((item) => {
    const w = (item.label.length + 1 + item.widest.length) * charW;
    if (cursor > 0 && cursor + w > innerW) {
      row += 1;
      cursor = 0;
    }
    const at = { ...item, x: cursor, row };
    cursor += w + charW * 4;
    return at;
  });
  const ledgerRows = row + 1;
  const ledgerHeight = ledgerRows * lineH + Math.round(fontSize * 0.4);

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

        <path
          d={`M${margin} ${ledgerTop}h${innerW}`}
          stroke={INK}
          strokeWidth={2}
          fill="none"
        />
        {placed.map((item) => (
          <text
            key={item.label}
            x={margin + item.x}
            y={ledgerTop + Math.round(fontSize * 1.6) + item.row * lineH}
            fontFamily={FONT}
            fontSize={fontSize}
          >
            <tspan fill={INK_2}>{`${item.label} `}</tspan>
            <tspan fill={INK} fontWeight={700}>
              {item.value}
            </tspan>
          </text>
        ))}
      </svg>
    </AbsoluteFill>
  );
};
