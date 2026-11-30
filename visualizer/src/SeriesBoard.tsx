import React from 'react';
import { z } from 'zod';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';

// Same flat print look as the grid replay. One cell per day. Cells tick in one
// at a time, then the current day lights up. Nothing here is a result: a cell
// is empty until a day has actually been solved.
const PAPER = '#E6E9E8';
const INK = '#14171A';
const INK_2 = '#4A4F57';
const VISITED = '#B9C0C4';
const SIGNAL = '#D9381E';

const FONT = "'Atkinson Hyperlegible Mono', monospace";
const CHAR_WIDTH_EM = 0.64;
const COLUMNS = 4;
const ROWS = 3;
const FIRST_TICK = 6;
const TICK_EVERY = 3;
const LIGHT_AT = 60;

export const SeriesBoardSchema = z.object({
  titleLines: z.array(z.string()),
  notes: z.array(z.string()),
  footer: z.array(z.tuple([z.string(), z.string()])),
  current: z.number().int().min(1).max(12),
  done: z.array(z.number().int().min(1).max(12)).optional(),
});
export type SeriesBoardProps = z.infer<typeof SeriesBoardSchema>;

export const SeriesBoard: React.FC<SeriesBoardProps> = ({
  titleLines,
  notes,
  footer,
  current,
  done = [],
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  const margin = Math.round(Math.min(width, height) * 0.06);
  const fs = Math.round(Math.min(width, height) * 0.032);
  const charW = fs * CHAR_WIDTH_EM;
  const lineH = Math.round(fs * 1.9);
  const gapY = Math.round(fs * 0.8);
  const innerW = width - margin * 2;

  let cursor = 0;
  let row = 0;
  const placed = footer.map(([label, value]) => {
    const w = (label.length + 1 + value.length) * charW;
    if (cursor > 0 && cursor + w > innerW) {
      row += 1;
      cursor = 0;
    }
    const at = { label, value, x: cursor, row };
    cursor += w + charW * 4;
    return at;
  });
  const ledgerHeight = (row + 1) * lineH + Math.round(fs * 0.4);
  const ledgerTop = height - margin - ledgerHeight;

  const g = Math.round(fs * 0.4);
  const areaH = height - margin * 2 - ledgerHeight - gapY;
  const cell = Math.floor(
    Math.min((innerW * 0.6 - (COLUMNS - 1) * g) / COLUMNS, (areaH - (ROWS - 1) * g) / ROWS),
  );
  const gridW = COLUMNS * cell + (COLUMNS - 1) * g;
  const gridBottom = margin + ROWS * cell + (ROWS - 1) * g;
  const textX = margin + gridW + margin;
  const titleSize = Math.round(fs * 1.8);
  const noteSize = Math.round(fs * 1.1);

  const cells = Array.from({ length: COLUMNS * ROWS }, (_, i) => {
    const day = i + 1;
    const visible = frame >= FIRST_TICK + i * TICK_EVERY;
    if (!visible) {
      return null;
    }
    const lit = day === current && frame >= LIGHT_AT;
    const solved = done.includes(day);
    const x = margin + (i % COLUMNS) * (cell + g);
    const y = margin + Math.floor(i / COLUMNS) * (cell + g);
    const fill = lit ? SIGNAL : solved ? VISITED : 'none';
    const stroke = lit ? SIGNAL : INK;
    const numeral = lit ? PAPER : INK;
    return (
      <g key={day}>
        <rect
          x={x + 1}
          y={y + 1}
          width={cell - 2}
          height={cell - 2}
          fill={fill}
          stroke={stroke}
          strokeWidth={2}
        />
        <text
          x={x + Math.round(cell * 0.1)}
          y={y + Math.round(cell * 0.1) + Math.round(cell * 0.3)}
          fontFamily={FONT}
          fontSize={Math.round(cell * 0.3)}
          fontWeight={700}
          fill={numeral}
        >
          {String(day).padStart(2, '0')}
        </text>
      </g>
    );
  });

  return (
    <AbsoluteFill style={{ background: PAPER }}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        {cells}

        {titleLines.map((line, i) => (
          <text
            key={line}
            x={textX}
            y={margin + titleSize + i * Math.round(titleSize * 1.15)}
            fontFamily={FONT}
            fontSize={titleSize}
            fontWeight={700}
            fill={INK}
          >
            {line}
          </text>
        ))}
        {notes.map((line, i) => (
          <text
            key={line}
            x={textX}
            y={gridBottom - (notes.length - 1 - i) * Math.round(noteSize * 1.6) - Math.round(noteSize * 0.3)}
            fontFamily={FONT}
            fontSize={noteSize}
            fill={INK_2}
          >
            {line}
          </text>
        ))}

        <path d={`M${margin} ${ledgerTop}h${innerW}`} stroke={INK} strokeWidth={2} fill="none" />
        {placed.map((item) => (
          <text
            key={item.label}
            x={margin + item.x}
            y={ledgerTop + Math.round(fs * 1.6) + item.row * lineH}
            fontFamily={FONT}
            fontSize={fs}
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
