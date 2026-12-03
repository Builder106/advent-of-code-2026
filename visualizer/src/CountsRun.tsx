import React from 'react';
import { z } from 'zod';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import {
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
} from './counts';
import { LedgerRows, layoutLedger, ledgerItems } from './Ledger';
import { CHAR_WIDTH_EM, FONT, INK, INK_2, PAPER, RULE, SIGNAL } from './look';

export const AocCountsRunSchema = z.object({
  traceJsonl: z.string(),
  day: z.number().int().min(1).max(25),
  language: z.string(),
  part1Ms: z.number().nonnegative().optional(),
  part2Ms: z.number().nonnegative().optional(),
  lines: z.number().int().nonnegative().optional(),
});
export type AocCountsRunProps = z.infer<typeof AocCountsRunSchema>;

const SEGMENT_GAP = 3;
const COLUMN_FILL = 0.75;
const CALLOUT_LABEL = 'same three, enlarged';

const rect = (x: number, y: number, w: number, h: number) =>
  `M${x.toFixed(2)} ${y.toFixed(2)}h${w.toFixed(2)}v${h.toFixed(2)}h${(-w).toFixed(2)}z`;

export const AocCountsRun: React.FC<AocCountsRunProps> = ({
  traceJsonl,
  day,
  language,
  part1Ms,
  part2Ms,
  lines,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  const trace = React.useMemo(() => parseCountsTrace(traceJsonl), [traceJsonl]);
  const top = React.useMemo(() => maxCount(trace), [trace]);
  const total = trace.adds.length;
  const phase = phaseAt(frame);
  const applied = addsAt(frame, total);
  const progress = sortProgress(frame);
  // Nothing glows after the read, so the last frames are a clean result.
  const hot = phase === 'read' ? hotAdds(total) : 0;
  const { counts, hot: hotTicks } = tally(trace.adds, applied, hot);
  const hotKeys = new Set(hotTicks.map(([value, tick]) => `${value}:${tick}`));
  const pickedKeys = new Set(phase === 'hold' ? trace.picked : []);

  const margin = Math.round(Math.min(width, height) * 0.06);
  const fontSize = Math.round(Math.min(width, height) * 0.032);
  const charW = fontSize * CHAR_WIDTH_EM;
  const innerW = width - margin * 2;
  const gapY = Math.round(fontSize * 0.8);

  const ledger = layoutLedger(
    ledgerItems({ day, language, part1Ms, part2Ms, lines }, 'step', applied, total),
    innerW,
    fontSize,
  );
  const ledgerTop = height - margin - ledger.height;

  const labelBand = Math.round(fontSize * 1.6);
  const baseline = ledgerTop - gapY - labelBand;
  const chartTop = margin + Math.round(fontSize * 2.4);
  const gutter = Math.round(charW * 2);
  const x0 = margin + gutter;
  const chartW = innerW - gutter;
  const unit = (baseline - chartTop) / Math.max(1, top);

  const inkPath: string[] = [];
  const hotPath: string[] = [];
  const pickPath: string[] = [];
  trace.sorted.forEach((value, rank) => {
    const count = counts.get(value) ?? 0;
    if (count === 0) {
      return;
    }
    const span = mixSpan(
      valueSpan(value, trace.lo, trace.hi, x0, chartW),
      rankSpan(rank, trace.sorted.length, x0, chartW),
      progress,
    );
    const w = span.w * COLUMN_FILL;
    const x = span.x + (span.w - w) / 2;
    for (let tick = 0; tick < count; tick += 1) {
      const y = baseline - (tick + 1) * unit + SEGMENT_GAP / 2;
      const d = rect(x, y, w, unit - SEGMENT_GAP);
      if (hotKeys.has(`${value}:${tick}`)) {
        hotPath.push(d);
      } else if (pickedKeys.has(value)) {
        pickPath.push(d);
      } else {
        inkPath.push(d);
      }
    }
  });

  // The picked columns are a few pixels wide in the sorted chart, so the final
  // hold draws the same columns again, larger, in the empty space above them.
  const calloutPath: string[] = [];
  let calloutLabel: { x: number; y: number } | undefined;
  let calloutPanel: { x: number; y: number; w: number; h: number } | undefined;
  if (phase === 'hold' && trace.picked.length > 0) {
    const clearRows = counts.get(trace.sorted[trace.picked.length]) ?? 0;
    const bottom = baseline - clearRows * unit - gapY;
    const tallest = Math.max(...trace.picked.map((value) => counts.get(value) ?? 0));
    const calloutUnit = Math.min(unit, (bottom - chartTop) / Math.max(1, tallest));
    const barW = Math.round(fontSize * 1.6);
    trace.picked.forEach((value, index) => {
      const x = x0 + charW * 2 + index * (barW + Math.round(fontSize * 0.5));
      for (let tick = 0; tick < (counts.get(value) ?? 0); tick += 1) {
        const y = bottom - (tick + 1) * calloutUnit + SEGMENT_GAP / 2;
        calloutPath.push(rect(x, y, barW, calloutUnit - SEGMENT_GAP));
      }
    });
    const labelX = x0 + charW * 2;
    const labelY = bottom - tallest * calloutUnit - Math.round(fontSize * 0.5);
    const pad = Math.round(fontSize * 0.5);
    calloutLabel = { x: labelX, y: labelY };
    // An inset with its own edge, so the small bars are not read against the
    // count rows behind them.
    calloutPanel = {
      x: labelX - pad,
      y: labelY - fontSize - pad,
      w: CALLOUT_LABEL.length * charW + pad * 2,
      h: bottom + pad - (labelY - fontSize - pad),
    };
  }

  const rules: string[] = [];
  const rowLabels: React.ReactNode[] = [];
  for (let row = 1; row <= top; row += 1) {
    const y = baseline - row * unit;
    rules.push(`M${x0} ${y.toFixed(2)}h${chartW}`);
    rowLabels.push(
      <text
        key={row}
        x={margin}
        y={baseline - (row - 0.5) * unit}
        dominantBaseline="central"
        fontFamily={FONT}
        fontSize={Math.round(fontSize * 0.8)}
        fill={INK_2}
      >
        {row}
      </text>,
    );
  }

  const sorted = progress >= 0.5;
  const captionY = margin + fontSize;
  const axisY = baseline + Math.round(fontSize * 1.3);

  return (
    <AbsoluteFill style={{ background: PAPER }}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <text x={margin} y={captionY} fontFamily={FONT} fontSize={fontSize}>
          {phase === 'read' ? (
            <tspan fill={INK_2}>one tick for every line read</tspan>
          ) : (
            <>
              <tspan fill={INK_2}>sorted by how often each number appears</tspan>
              {phase === 'hold' && (
                <tspan fill={INK} fontWeight={700} dx={charW * 3}>
                  red marks the three that appear least
                </tspan>
              )}
            </>
          )}
        </text>

        <path d={rules.join('')} stroke={RULE} strokeWidth={1} fill="none" />
        {rowLabels}
        <path
          d={`M${x0} ${baseline}h${chartW}`}
          stroke={INK}
          strokeWidth={2}
          fill="none"
        />
        {calloutPanel && (
          <rect
            x={calloutPanel.x}
            y={calloutPanel.y}
            width={calloutPanel.w}
            height={calloutPanel.h}
            fill={PAPER}
            stroke={INK}
            strokeWidth={2}
          />
        )}
        {inkPath.length > 0 && <path d={inkPath.join('')} fill={INK} />}
        {pickPath.length > 0 && <path d={pickPath.join('')} fill={SIGNAL} />}
        {hotPath.length > 0 && <path d={hotPath.join('')} fill={SIGNAL} />}
        {calloutPath.length > 0 && <path d={calloutPath.join('')} fill={SIGNAL} />}
        {calloutLabel && (
          <text
            x={calloutLabel.x}
            y={calloutLabel.y}
            fontFamily={FONT}
            fontSize={fontSize}
            fill={INK}
          >
            {CALLOUT_LABEL}
          </text>
        )}

        <text
          x={x0}
          y={axisY}
          fontFamily={FONT}
          fontSize={Math.round(fontSize * 0.8)}
          fill={INK_2}
        >
          {sorted ? 'fewest' : trace.lo}
        </text>
        <text
          x={x0 + chartW}
          y={axisY}
          textAnchor="end"
          fontFamily={FONT}
          fontSize={Math.round(fontSize * 0.8)}
          fill={INK_2}
        >
          {sorted ? 'most' : trace.hi}
        </text>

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
