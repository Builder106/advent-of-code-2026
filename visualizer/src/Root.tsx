import '@fontsource/atkinson-hyperlegible-mono/400.css';
import '@fontsource/atkinson-hyperlegible-mono/700.css';

import React from 'react';
import { Composition, type CalculateMetadataFunction, registerRoot } from 'remotion';
import { AocGridRun, AocGridRunSchema, type AocGridRunProps } from './GridRun';
import { AocCountsRun, AocCountsRunSchema, type AocCountsRunProps } from './CountsRun';
import { COUNTS_DURATION } from './counts';
import { SeriesBoard, SeriesBoardSchema, type SeriesBoardProps } from './SeriesBoard';
import { SYNTHETIC_COUNTS_TINY } from './synthetic-counts';
import { SYNTHETIC_FLOOD_FILL_SMALL } from './synthetic-flood-fill';
import { durationFor, parseGridTrace } from './trace';

const calculateMetadata: CalculateMetadataFunction<AocGridRunProps> = ({ props }) => ({
  durationInFrames: durationFor(parseGridTrace(props.traceJsonl).steps.length),
});

const Root: React.FC = () => (
  <>
    <Composition
      id="aoc-grid-run"
      component={AocGridRun}
      schema={AocGridRunSchema}
      durationInFrames={durationFor(0)}
      fps={30}
      width={1920}
      height={1080}
      calculateMetadata={calculateMetadata}
      defaultProps={
        {
          traceJsonl: SYNTHETIC_FLOOD_FILL_SMALL,
          day: 1,
          language: 'sample',
        } as AocGridRunProps
      }
    />
    <Composition
      id="aoc-counts-run"
      component={AocCountsRun}
      schema={AocCountsRunSchema}
      durationInFrames={COUNTS_DURATION}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={
        {
          traceJsonl: SYNTHETIC_COUNTS_TINY,
          day: 1,
          language: 'sample',
        } as AocCountsRunProps
      }
    />
    <Composition
      id="aoc-series-board"
      component={SeriesBoard}
      schema={SeriesBoardSchema}
      durationInFrames={150}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={
        {
          titleLines: ['advent of code', '2026'],
          notes: ['one puzzle a day', 'a video of each solve', 'run times in the repo'],
          footer: [
            ['days', '12'],
            ['langs', 'OCaml, Python, TypeScript'],
            ['starts', 'dec 1'],
          ],
          current: 1,
        } as SeriesBoardProps
      }
    />
  </>
);

registerRoot(Root);
