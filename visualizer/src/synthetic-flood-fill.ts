/**
 * SYNTHETIC LAYOUT FIXTURE. NOT A PUZZLE. NOT AN INPUT. NEVER POST.
 *
 * A flood fill over a randomly generated grid, written only so the renderer
 * has something to draw without a real puzzle. The grid is made up (seeded, so
 * it is repeatable). The fill is a real breadth-first search, so the steps are
 * true algorithm state, but the input is invented. Real runs use traces that a
 * solution writes from a real puzzle input.
 */

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

export function makeSyntheticFloodFill(
  width: number,
  height: number,
  seed = 7,
): string {
  const random = seededRandom(seed);
  const grid: string[][] = [];
  for (let y = 0; y < height; y += 1) {
    const row: string[] = [];
    for (let x = 0; x < width; x += 1) {
      row.push(random() < 0.22 ? '#' : '.');
    }
    grid.push(row);
  }
  const startX = Math.floor(width / 2);
  const startY = Math.floor(height / 2);
  grid[startY][startX] = '.';

  const header = {
    v: 1,
    kind: 'grid',
    width,
    height,
    rows: grid.map((row) => row.join('')),
  };
  const lines = [JSON.stringify(header)];

  const seen = new Set<number>([startY * width + startX]);
  let layer: Array<[number, number]> = [[startX, startY]];
  while (layer.length > 0) {
    lines.push(
      JSON.stringify({ set: layer.map(([x, y]) => [x, y, 'o']) }),
    );
    const next: Array<[number, number]> = [];
    for (const [x, y] of layer) {
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const nx = x + dx;
        const ny = y + dy;
        const key = ny * width + nx;
        if (
          nx >= 0 &&
          ny >= 0 &&
          nx < width &&
          ny < height &&
          grid[ny][nx] === '.' &&
          !seen.has(key)
        ) {
          seen.add(key);
          next.push([nx, ny]);
        }
      }
    }
    layer = next;
  }
  return lines.join('\n');
}

export const SYNTHETIC_FLOOD_FILL_SMALL = makeSyntheticFloodFill(36, 18);
export const SYNTHETIC_FLOOD_FILL_LARGE = makeSyntheticFloodFill(120, 64);
