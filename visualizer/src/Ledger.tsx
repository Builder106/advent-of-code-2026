import React from 'react';
import { CHAR_WIDTH_EM, FONT, INK, INK_2 } from './look';

export interface LedgerItem {
  label: string;
  value: string;
  /** Longest value this item will show, used to reserve space. */
  widest: string;
}

export function formatMs(value: number | undefined): string {
  if (value === undefined) {
    return '--';
  }
  return value < 100 ? `${value.toFixed(1)} ms` : `${Math.round(value)} ms`;
}

export interface LedgerStats {
  day: number;
  language: string;
  part1Ms?: number;
  part2Ms?: number;
  lines?: number;
}

/** The items every day shows, in the same order, ending with a step counter. */
export function ledgerItems(
  stats: LedgerStats,
  stepLabel: string,
  step: number,
  total: number,
): LedgerItem[] {
  const lines = stats.lines === undefined ? '--' : String(stats.lines);
  return [
    { label: 'day', value: String(stats.day).padStart(2, '0'), widest: '00' },
    { label: 'lang', value: stats.language, widest: stats.language },
    { label: 'p1', value: formatMs(stats.part1Ms), widest: formatMs(stats.part1Ms) },
    { label: 'p2', value: formatMs(stats.part2Ms), widest: formatMs(stats.part2Ms) },
    { label: 'lines', value: lines, widest: lines },
    { label: stepLabel, value: `${step}/${total}`, widest: `${total}/${total}` },
  ];
}

export interface LedgerLayout {
  placed: Array<LedgerItem & { x: number; row: number }>;
  lineH: number;
  height: number;
}

/** Packs items left to right, wrapping to a new row when one would overflow. */
export function layoutLedger(
  items: LedgerItem[],
  innerW: number,
  fontSize: number,
): LedgerLayout {
  const charW = fontSize * CHAR_WIDTH_EM;
  const lineH = Math.round(fontSize * 1.9);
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
  return { placed, lineH, height: (row + 1) * lineH + Math.round(fontSize * 0.4) };
}

interface LedgerRowsProps {
  layout: LedgerLayout;
  margin: number;
  innerW: number;
  top: number;
  fontSize: number;
}

/** A rule and the ledger text under it, as SVG children. */
export const LedgerRows: React.FC<LedgerRowsProps> = ({
  layout,
  margin,
  innerW,
  top,
  fontSize,
}) => (
  <>
    <path d={`M${margin} ${top}h${innerW}`} stroke={INK} strokeWidth={2} fill="none" />
    {layout.placed.map((item) => (
      <text
        key={item.label}
        x={margin + item.x}
        y={top + Math.round(fontSize * 1.6) + item.row * layout.lineH}
        fontFamily={FONT}
        fontSize={fontSize}
      >
        <tspan fill={INK_2}>{`${item.label} `}</tspan>
        <tspan fill={INK} fontWeight={700}>
          {item.value}
        </tspan>
      </text>
    ))}
  </>
);
