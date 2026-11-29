import '@fontsource/atkinson-hyperlegible-mono/400.css';
import '@fontsource/atkinson-hyperlegible-mono/700.css';

import React from 'react';
import { Composition, type CalculateMetadataFunction, registerRoot } from 'remotion';
import { AocGridRun, AocGridRunSchema, type AocGridRunProps } from './GridRun';
import { SYNTHETIC_FLOOD_FILL_SMALL } from './synthetic-flood-fill';
import { durationFor, parseGridTrace } from './trace';

const calculateMetadata: CalculateMetadataFunction<AocGridRunProps> = ({ props }) => ({
  durationInFrames: durationFor(parseGridTrace(props.traceJsonl).steps.length),
});

const Root: React.FC = () => (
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
);

registerRoot(Root);
