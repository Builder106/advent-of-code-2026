import { readFileSync } from "node:fs";

const program = [...readFileSync("input.txt", "utf8").trim()];
const colors = "roygbv";
const order = "rvbgyo";
program.sort((a, b) => order.indexOf(a) - order.indexOf(b));

let at = 0;
let total = 0;

for (const color of program) {
  const next = colors.indexOf(color);
  total += (next - at + 6) % 6 || 6;
  at = next;
}

console.log(total);
