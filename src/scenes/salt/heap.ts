// The heap of coins, packed the way salt's site packs it (coinPile in
// packages/site/src/jar.ts): 1,337 coins in a jar that holds 1,500, the
// largest share at the bottom, each coin in the colour of whoever owns that
// height of the heap.

interface Coin {
  x: number;
  y: number;
  r: number;
  color: string;
}

const JAR_WIDTH = 100;
const JAR_HEIGHT = 154;
const JAR_CAPACITY = 1500;
const CENTRE = JAR_WIDTH / 2;
const RADIUS = 7.5;

// Coins sit in a hex grid with a little air between them.
const COLUMN = RADIUS * 2.2;
const ROW = COLUMN * 0.866;

const shares = [
  { swears: 820, color: "var(--peach)" }, // Claude Code
  { swears: 352, color: "var(--green)" }, // Codex
  { swears: 165, color: "var(--blue)" }, // Cursor
];
const total = shares.reduce((sum, { swears }) => sum + swears, 0);

function pack() {
  const fillLine = JAR_HEIGHT * (1 - total / JAR_CAPACITY);
  const reach = Math.ceil((CENTRE + RADIUS) / COLUMN);
  const spots: { x: number; y: number }[] = [];

  for (let row = 0; ; row++) {
    const y = JAR_HEIGHT - RADIUS - row * ROW;
    // How much of this row is under the fill line. A partly filled top row
    // only gets coins near the middle, so the heap has a peak.
    const filled = Math.min(1, (y + RADIUS - fillLine) / (2 * RADIUS));
    if (row > 0 && (filled <= 0 || y - RADIUS < 2)) break;

    const halfWidth =
      filled >= 1 ? Infinity : Math.max(row === 0 ? 0 : -1, filled * (CENTRE + RADIUS));
    const shift = row % 2 ? COLUMN / 2 : 0;
    for (let column = -reach; column <= reach; column++) {
      const x = CENTRE + shift + column * COLUMN;
      if (Math.abs(x - CENTRE) <= halfWidth + 0.01) spots.push({ x, y });
    }
    if (filled < 1) break;
  }
  return spots;
}

/** The colour at a height of the heap, from 0 at the bottom to 1 at the top. */
function colorAt(height: number) {
  let below = 0;
  for (const { swears, color } of shares) {
    below += swears / total;
    if (height < below) return color;
  }
  return shares.at(-1)!.color;
}

export const heap: Coin[] = pack().map((spot, i, all) => ({
  ...spot,
  r: RADIUS,
  color: colorAt(i / all.length),
}));

// The new coin settles in a gap one row over the heap's top coin, the one
// nearest the middle if several share that row.
const offCentre = ({ x }: Coin) => Math.abs(x - CENTRE);
const top = heap.reduce((a, b) =>
  b.y < a.y || (b.y === a.y && offCentre(b) < offCentre(a)) ? b : a,
);
export const newCoin: Coin = {
  x: top.x + COLUMN / 2,
  y: top.y - ROW,
  r: RADIUS,
  color: "var(--peach)",
};
