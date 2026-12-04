# Visualizer

This tool turns a trace, a log of what a solution did step by step, into a short video. Every frame is drawn from what the program did.

## How it works

Each solution writes its own trace file when you ask it to. There is no shared helper yet. The file has one line per step: the first line holds the starting grid, and each later line lists the cells that changed. Replaying the lines in order rebuilds the run.

```
{"v":1,"kind":"grid","width":4,"height":2,"rows":["#...","...."]}
{"set":[[1,0,"o"]]}
{"set":[[2,0,"o"],[1,1,"o"]]}
```

In the grid, a space is blank, `.` is open floor, `#` is a wall, and any other character is a marked cell.

## Rendering a video

Install the dependencies, turn the trace into a props file, and render it:

```
npm install
jq -Rs '{traceJsonl: ., day: 3, language: "ocaml", part1Ms: 4.2, part2Ms: 11.8, lines: 212}' traces/day03.jsonl > props.json
npm run render -- out/day03.mp4 --props=props.json
```

`npm run studio` opens a preview. It shows a made-up grid from `src/synthetic-flood-fill.ts`, which is not a puzzle.

The look is flat: grey paper, black walls, grey visited cells, and red for what changed in the last few steps. The video is 1920 by 1080 at 30 frames per second. Playback takes 4 to 20 seconds, followed by a 2 second hold with no red, so the last frame is a clean result.

## Series board

The `aoc-series-board` composition draws one cell per day with the current day lit, as a cover for the whole run. Render it with `npx remotion render src/Root.tsx aoc-series-board out/board.mp4`. The text and the lit day are the default props in `src/Root.tsx`.

## Counting puzzles

Some puzzles tally how often each number appears. The `aoc-counts-run` composition draws those: one tick per line the program reads, stacked in a column for each value, then the columns slide into the order the program sorted them. The three values it used turn red and are drawn again, larger, in an inset.

The trace has a header with the lowest and highest value, one `{"add":412}` line for each number read, and a last line with the sorted values and the ones the program picked:

```
{"v":1,"kind":"counts","lo":100,"hi":999}
{"add":412}
{"sorted":[412],"picked":[412]}
```

The renderer rejects a trace whose sorted line does not match its own counts, so a bug in the writer shows up before a video does. The ledger takes the same props as the grid video. It plays for 17 seconds at 1920 by 1080.

## Captioned clips

A rendered replay is silent. To post one, cut it together with the recorded narration and captions. The captions use the same black and grey as the visualizer, set in Atkinson Hyperlegible Mono, which has an open license.

- Captions are only the words that were said. Speech-to-text gets names and short words wrong, so check every line against the audio before posting.
- Key terms, such as the names of data types and operations, print in the signal red so viewers can follow them. Keep that list short.
- Each caption bounces in over about a fifth of a second, then stays until the next line.
- Typing plays at real speed, so the explanation stays in. Speeding it up hides the reasoning.
- Anything on screen that shows puzzle data is cut or covered. Check every frame of the editor and browser, not only a sample of them.

## Limits

Only grids and counting puzzles work so far. A trace starts from your puzzle data, so a video made from it shows that data. Advent of Code asks people not to publish puzzle inputs, so check its rules before you post one. Traces are gitignored in this repository.
