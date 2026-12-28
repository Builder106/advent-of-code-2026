# Advent of Code 2026

These are my solutions to Advent of Code 2026, a set of programming puzzles that unlock one a day from December 1. Last year there were twelve, and I expect the same this year.

Each day I pick OCaml, Python or TypeScript, solve the puzzle myself, and post a short video of it on X and LinkedIn. I'm doing this in public so anyone can see what each day took.

The solving is mine. The voice and face in the videos are a digital twin of me reading a script I wrote from that day's session, so the presenter is generated. Everything else in the video is real: the screen recording is the actual solve, the timings come from real runs, and the graphics tool is in [visualizer](visualizer).

## Daily results

Each row has the language, how long each part takes to run, and the number of lines. The numbers come from real runs. Every day is a different puzzle in a different language, so the timings can't tell you which language is faster.

| Day | Language | Part 1 (ms) | Part 2 (ms) | Lines |
| :-- | :-- | --: | --: | --: |
| [1](https://adventofcode.com/2026/day/1) | Python |  | 1.2 | 15 |
| [2](https://adventofcode.com/2026/day/2) |  |  |  |  |
| [3](https://adventofcode.com/2026/day/3) |  |  |  |  |
| [4](https://adventofcode.com/2026/day/4) |  |  |  |  |
| [5](https://adventofcode.com/2026/day/5) |  |  |  |  |
| [6](https://adventofcode.com/2026/day/6) |  |  |  |  |
| [7](https://adventofcode.com/2026/day/7) |  |  |  |  |
| [8](https://adventofcode.com/2026/day/8) |  |  |  |  |
| [9](https://adventofcode.com/2026/day/9) |  |  |  |  |
| [10](https://adventofcode.com/2026/day/10) |  |  |  |  |
| [11](https://adventofcode.com/2026/day/11) |  |  |  |  |
| [12](https://adventofcode.com/2026/day/12) |  |  |  |  |

## Puzzle text and data

Every person gets their own puzzle data from the site, and Advent of Code asks people not to publish it or the puzzle text. This repo has neither. The day numbers in the table link to the puzzles. To run a solution, download your own data from the site first.

## Folders

Each day gets a numbered folder, `1` through `12`, and one commit. The `visualizer` folder is separate and has its own README.

Making a video is three steps. `twin.sh` renders a narration in my own voice and face through the HeyGen API, `compose.sh` puts that transparent clip over the screen recording with captions, and `check-raw.sh` checks a take before either runs. `fonts` holds the caption font.
