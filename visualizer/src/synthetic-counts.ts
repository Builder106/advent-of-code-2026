/**
 * SYNTHETIC. A hand-written twelve-number trace so the studio opens without
 * real puzzle data. It is not a puzzle input and no result comes from it.
 */
export const SYNTHETIC_COUNTS_TINY = [
  '{"v":1,"kind":"counts","lo":1,"hi":9}',
  ...[3, 5, 3, 7, 5, 3, 8, 2, 5, 7, 3, 1].map((add) => `{"add":${add}}`),
  '{"sorted":[1,2,8,7,5,3],"picked":[1,2,8]}',
].join('\n');
