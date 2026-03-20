import { Dimensions } from "react-native";

const { width: SW, height: SH } = Dimensions.get("window");

export const WORLD_SCALE = 8;
export const WORLD_WIDTH = SW * WORLD_SCALE;
export const GROUND_OFFSET = 140;
export const GROUND_Y = SH - GROUND_OFFSET;

export const CHAR_SIZE = 44;
export const COIN_SIZE = 28;
export const BOOSTER_SIZE = 34;

export const LAUNCH_PAD_X = 100;

export const INFINITE_LEVEL_ID = 0;

export interface LevelObject {
  id: string;
  type: "coin" | "booster";
  x: number;
  y: number;
  value: number;
  collected: boolean;
}

export interface LevelConfig {
  id: number;
  name: string;
  gravity: number;
  maxVX: number;
  maxVY: number;
  objects: Omit<LevelObject, "collected">[];
  starThresholds: [number, number, number];
  infinite?: boolean;
}

// Helpers
const G = GROUND_Y;
function coin(id: string, x: number, aboveGround: number, value: number): Omit<LevelObject, "collected"> {
  return { id, type: "coin", x, y: G - aboveGround - COIN_SIZE, value };
}
function booster(id: string, x: number, aboveGround: number): Omit<LevelObject, "collected"> {
  return { id, type: "booster", x, y: G - aboveGround - BOOSTER_SIZE, value: 0 };
}

// ─────────────────────────────────────────────────────────────────────────────
// BOOSTER CHAIN DESIGN
//
// At max power (power=1.0), the launch angle is 45° and:
//   vx ≈ maxVX × 0.636   vy₀ ≈ −maxVY × 0.707
//
// Natural arc peak (from launch pad x=100):
//   t_peak = maxVY×0.707 / gravity
//   x_peak = 100 + vx × t_peak
//   h_peak = vy₀² / (2×gravity)   [px above ground]
//
// Each booster gives −380 px/s vertical impulse.
// After hitting a booster near a peak (vy≈0), the extra height gained ≈ 380²/(2×g) = ~100px.
// Extra horizontal reach per boost ≈ vx × (380/gravity × 2) ≈ vx × 0.53s
//
// Boosters are placed AT the successive arc peaks so the optimal-power launch
// passes through all of them in sequence.  Coins cluster near but not exactly
// on the critical path so some skill is needed to collect all.
// ─────────────────────────────────────────────────────────────────────────────

export const LEVELS: LevelConfig[] = [
  // ── Level 1 ── Liftoff ───────────────────────────────────────────────────
  // vx≈350, vy₀≈580, gravity=720
  // Natural peak: x≈380 (≈SW), h≈234px
  // B1 at SW*0.97, h=228  →  post-B1 peak: x≈560, h≈328
  // B2 at SW*1.45, h=318  →  post-B2 peak: x≈740, h≈418
  // Lands (no B3) at x≈1120 (≈SW*2.9)
  {
    id: 1,
    name: "Liftoff",
    gravity: 720,
    maxVX: 550,
    maxVY: 820,
    starThresholds: [80, 150, 240],
    objects: [
      // Easy low coins on the way to B1
      coin("c1", SW * 0.30, 90,  10),
      coin("c2", SW * 0.55, 130, 10),
      coin("c3", SW * 0.75, 180, 10),
      // B1 — natural arc peak
      booster("b1", SW * 0.97, 228),
      // Mid coins post-B1
      coin("c4", SW * 1.10, 280, 15),
      coin("c5", SW * 1.25, 310, 15),
      coin("c6", SW * 1.38, 300, 15),
      // B2 — post-B1 peak
      booster("b2", SW * 1.45, 318),
      // High coins post-B2
      coin("c7", SW * 1.60, 390, 20),
      coin("c8", SW * 1.78, 380, 20),
      coin("c9", SW * 2.00, 340, 20),
      // Descent coins
      coin("c10", SW * 2.30, 220, 15),
      coin("c11", SW * 2.60, 130, 10),
      coin("c12", SW * 2.85, 90,  10),
    ],
  },

  // ── Level 2 ── Orbit ──────────────────────────────────────────────────────
  // vx≈361, vy₀≈600, gravity=700
  // Natural peak: x≈395, h≈257px
  // 3 boosters — longer than L1
  {
    id: 2,
    name: "Orbit",
    gravity: 700,
    maxVX: 568,
    maxVY: 848,
    starThresholds: [110, 200, 320],
    objects: [
      coin("c1", SW * 0.28, 100, 10),
      coin("c2", SW * 0.50, 160, 10),
      coin("c3", SW * 0.72, 210, 10),
      coin("c4", SW * 0.90, 240, 10),
      // B1
      booster("b1", SW * 1.01, 255),
      coin("c5", SW * 1.15, 310, 15),
      coin("c6", SW * 1.32, 340, 15),
      // B2
      booster("b2", SW * 1.52, 348),
      coin("c7", SW * 1.70, 420, 20),
      coin("c8", SW * 1.90, 400, 20),
      coin("c9", SW * 2.10, 380, 20),
      // B3
      booster("b3", SW * 2.30, 360),
      coin("c10", SW * 2.50, 420, 25),
      coin("c11", SW * 2.75, 370, 20),
      coin("c12", SW * 3.00, 260, 15),
      coin("c13", SW * 3.25, 150, 10),
      coin("c14", SW * 3.45, 90,  10),
    ],
  },

  // ── Level 3 ── Stratosphere ───────────────────────────────────────────────
  {
    id: 3,
    name: "Stratosphere",
    gravity: 690,
    maxVX: 585,
    maxVY: 875,
    starThresholds: [130, 240, 390],
    objects: [
      coin("c1", SW * 0.25, 90,  10),
      coin("c2", SW * 0.45, 140, 10),
      coin("c3", SW * 0.65, 200, 10),
      coin("c4", SW * 0.85, 250, 10),
      // B1 — natural peak
      booster("b1", SW * 1.02, 268),
      coin("c5", SW * 1.18, 320, 15),
      coin("c6", SW * 1.35, 350, 15),
      // B2
      booster("b2", SW * 1.54, 365),
      coin("c7", SW * 1.72, 430, 20),
      coin("c8", SW * 1.95, 420, 20),
      // B3
      booster("b3", SW * 2.18, 390),
      coin("c9", SW * 2.40, 450, 25),
      coin("c10", SW * 2.62, 430, 25),
      // B4 — fourth boost for extra distance
      booster("b4", SW * 2.85, 370),
      coin("c11", SW * 3.10, 400, 25),
      coin("c12", SW * 3.35, 320, 20),
      coin("c13", SW * 3.60, 200, 15),
      coin("c14", SW * 3.85, 100, 10),
    ],
  },

  // ── Level 4 ── Asteroid Field ─────────────────────────────────────────────
  // Dense coins — many in clusters, harder to collect all
  {
    id: 4,
    name: "Asteroid Field",
    gravity: 710,
    maxVX: 605,
    maxVY: 900,
    starThresholds: [150, 290, 470],
    objects: [
      // Cluster 1 — low
      coin("c1",  SW * 0.22, 80,  10),
      coin("c2",  SW * 0.35, 120, 10),
      coin("c3",  SW * 0.48, 160, 10),
      coin("c4",  SW * 0.70, 220, 10),
      coin("c5",  SW * 0.88, 260, 10),
      // B1
      booster("b1", SW * 1.04, 275),
      // Cluster 2 — mid
      coin("c6",  SW * 1.20, 320, 15),
      coin("c7",  SW * 1.35, 355, 15),
      coin("c8",  SW * 1.50, 360, 15),
      // B2
      booster("b2", SW * 1.56, 375),
      // Cluster 3 — high
      coin("c9",  SW * 1.75, 430, 20),
      coin("c10", SW * 1.92, 450, 20),
      coin("c11", SW * 2.08, 440, 20),
      // B3
      booster("b3", SW * 2.25, 400),
      // Cluster 4
      coin("c12", SW * 2.45, 460, 25),
      coin("c13", SW * 2.65, 445, 25),
      coin("c14", SW * 2.85, 420, 25),
      // B4
      booster("b4", SW * 3.05, 370),
      // Cluster 5 — descending
      coin("c15", SW * 3.28, 390, 25),
      coin("c16", SW * 3.52, 310, 20),
      coin("c17", SW * 3.75, 200, 15),
      coin("c18", SW * 4.00, 100, 10),
    ],
  },

  // ── Level 5 ── Solar Winds ────────────────────────────────────────────────
  // Higher max velocity — player goes faster and further
  {
    id: 5,
    name: "Solar Winds",
    gravity: 730,
    maxVX: 625,
    maxVY: 930,
    starThresholds: [180, 340, 550],
    objects: [
      coin("c1",  SW * 0.20, 100, 10),
      coin("c2",  SW * 0.38, 160, 10),
      coin("c3",  SW * 0.58, 230, 10),
      coin("c4",  SW * 0.80, 270, 10),
      // B1
      booster("b1", SW * 1.00, 285),
      coin("c5",  SW * 1.18, 340, 15),
      coin("c6",  SW * 1.38, 375, 15),
      // B2
      booster("b2", SW * 1.58, 390),
      coin("c7",  SW * 1.78, 455, 20),
      coin("c8",  SW * 2.00, 465, 20),
      // B3
      booster("b3", SW * 2.22, 420),
      coin("c9",  SW * 2.45, 480, 25),
      coin("c10", SW * 2.68, 460, 25),
      // B4
      booster("b4", SW * 2.90, 410),
      coin("c11", SW * 3.15, 455, 25),
      coin("c12", SW * 3.40, 400, 25),
      // B5
      booster("b5", SW * 3.62, 360),
      coin("c13", SW * 3.88, 380, 30),
      coin("c14", SW * 4.12, 300, 20),
      coin("c15", SW * 4.38, 190, 15),
      coin("c16", SW * 4.60, 95,  10),
    ],
  },

  // ── Level 6 ── Nebula Drift ───────────────────────────────────────────────
  // Coins placed in subtle arcs — need precise timing to collect all
  {
    id: 6,
    name: "Nebula Drift",
    gravity: 720,
    maxVX: 645,
    maxVY: 955,
    starThresholds: [210, 400, 640],
    objects: [
      coin("c1",  SW * 0.18, 110, 10),
      coin("c2",  SW * 0.34, 170, 10),
      coin("c3",  SW * 0.52, 240, 10),
      coin("c4",  SW * 0.74, 280, 10),
      // B1
      booster("b1", SW * 0.98, 295),
      coin("c5",  SW * 1.14, 350, 15),
      coin("c6",  SW * 1.32, 385, 15),
      coin("c7",  SW * 1.48, 390, 15),
      // B2
      booster("b2", SW * 1.62, 400),
      coin("c8",  SW * 1.82, 465, 20),
      coin("c9",  SW * 2.02, 475, 20),
      // B3
      booster("b3", SW * 2.24, 440),
      coin("c10", SW * 2.46, 495, 25),
      coin("c11", SW * 2.68, 480, 25),
      coin("c12", SW * 2.90, 455, 25),
      // B4
      booster("b4", SW * 3.12, 420),
      coin("c13", SW * 3.36, 465, 30),
      coin("c14", SW * 3.60, 420, 25),
      // B5
      booster("b5", SW * 3.82, 380),
      coin("c15", SW * 4.08, 400, 30),
      coin("c16", SW * 4.35, 330, 25),
      coin("c17", SW * 4.60, 210, 15),
      coin("c18", SW * 4.85, 100, 10),
    ],
  },

  // ── Level 7 ── Pulsar Ring ────────────────────────────────────────────────
  // Tight booster windows — timing matters a lot
  {
    id: 7,
    name: "Pulsar Ring",
    gravity: 740,
    maxVX: 660,
    maxVY: 980,
    starThresholds: [240, 460, 740],
    objects: [
      coin("c1",  SW * 0.16, 120, 10),
      coin("c2",  SW * 0.30, 180, 10),
      coin("c3",  SW * 0.46, 250, 10),
      coin("c4",  SW * 0.68, 290, 10),
      coin("c5",  SW * 0.88, 305, 10),
      // B1
      booster("b1", SW * 1.02, 310),
      coin("c6",  SW * 1.18, 365, 15),
      coin("c7",  SW * 1.36, 400, 15),
      // B2
      booster("b2", SW * 1.60, 408),
      coin("c8",  SW * 1.80, 475, 20),
      coin("c9",  SW * 2.02, 488, 20),
      // B3
      booster("b3", SW * 2.26, 455),
      coin("c10", SW * 2.50, 510, 25),
      coin("c11", SW * 2.74, 495, 25),
      // B4
      booster("b4", SW * 2.98, 460),
      coin("c12", SW * 3.22, 510, 30),
      coin("c13", SW * 3.48, 475, 30),
      // B5
      booster("b5", SW * 3.72, 430),
      coin("c14", SW * 3.98, 465, 30),
      coin("c15", SW * 4.25, 400, 25),
      // B6
      booster("b6", SW * 4.50, 370),
      coin("c16", SW * 4.78, 385, 30),
      coin("c17", SW * 5.05, 300, 25),
      coin("c18", SW * 5.30, 190, 15),
      coin("c19", SW * 5.55, 100, 10),
    ],
  },

  // ── Level 8 ── Quasar Storm ───────────────────────────────────────────────
  // Heavier gravity — arcs are shorter, need more boosters
  {
    id: 8,
    name: "Quasar Storm",
    gravity: 760,
    maxVX: 680,
    maxVY: 1005,
    starThresholds: [280, 530, 850],
    objects: [
      coin("c1",  SW * 0.14, 130, 10),
      coin("c2",  SW * 0.28, 195, 10),
      coin("c3",  SW * 0.44, 265, 10),
      coin("c4",  SW * 0.65, 310, 10),
      // B1
      booster("b1", SW * 0.97, 320),
      coin("c5",  SW * 1.12, 380, 15),
      coin("c6",  SW * 1.28, 415, 15),
      // B2
      booster("b2", SW * 1.52, 420),
      coin("c7",  SW * 1.72, 490, 20),
      coin("c8",  SW * 1.94, 500, 20),
      // B3
      booster("b3", SW * 2.18, 465),
      coin("c9",  SW * 2.42, 520, 25),
      coin("c10", SW * 2.66, 505, 25),
      // B4
      booster("b4", SW * 2.90, 475),
      coin("c11", SW * 3.16, 520, 30),
      coin("c12", SW * 3.42, 490, 30),
      // B5
      booster("b5", SW * 3.68, 445),
      coin("c13", SW * 3.96, 480, 30),
      coin("c14", SW * 4.24, 440, 30),
      // B6
      booster("b6", SW * 4.50, 400),
      coin("c15", SW * 4.78, 430, 35),
      coin("c16", SW * 5.06, 370, 30),
      // B7
      booster("b7", SW * 5.32, 340),
      coin("c17", SW * 5.60, 360, 30),
      coin("c18", SW * 5.88, 280, 20),
      coin("c19", SW * 6.12, 170, 15),
      coin("c20", SW * 6.35, 95,  10),
    ],
  },

  // ── Level 9 ── Event Horizon ──────────────────────────────────────────────
  // Coins worth more but placed at extreme heights — very high skill ceiling
  {
    id: 9,
    name: "Event Horizon",
    gravity: 780,
    maxVX: 700,
    maxVY: 1030,
    starThresholds: [320, 620, 980],
    objects: [
      coin("c1",  SW * 0.12, 140, 10),
      coin("c2",  SW * 0.24, 210, 10),
      coin("c3",  SW * 0.38, 280, 10),
      coin("c4",  SW * 0.56, 325, 10),
      coin("c5",  SW * 0.78, 340, 10),
      // B1
      booster("b1", SW * 1.00, 335),
      coin("c6",  SW * 1.16, 395, 15),
      coin("c7",  SW * 1.34, 430, 15),
      // B2
      booster("b2", SW * 1.58, 432),
      coin("c8",  SW * 1.78, 505, 20),
      coin("c9",  SW * 2.00, 518, 20),
      // B3
      booster("b3", SW * 2.24, 480),
      coin("c10", SW * 2.50, 535, 25),
      coin("c11", SW * 2.76, 520, 25),
      // B4
      booster("b4", SW * 3.00, 490),
      coin("c12", SW * 3.28, 540, 30),
      coin("c13", SW * 3.56, 515, 30),
      // B5
      booster("b5", SW * 3.82, 480),
      coin("c14", SW * 4.10, 525, 35),
      coin("c15", SW * 4.40, 495, 35),
      // B6
      booster("b6", SW * 4.68, 455),
      coin("c16", SW * 4.98, 490, 35),
      coin("c17", SW * 5.28, 450, 35),
      // B7
      booster("b7", SW * 5.56, 415),
      coin("c18", SW * 5.86, 440, 40),
      coin("c19", SW * 6.16, 385, 35),
      // B8
      booster("b8", SW * 6.44, 360),
      coin("c20", SW * 6.74, 380, 40),
      coin("c21", SW * 7.00, 300, 30),
      coin("c22", SW * 7.20, 180, 15),
      coin("c23", SW * 7.40, 90,  10),
    ],
  },

  // ── Level 10 ── Singularity ───────────────────────────────────────────────
  // Maximum challenge — everything perfectly placed, no room for error
  {
    id: 10,
    name: "Singularity",
    gravity: 800,
    maxVX: 720,
    maxVY: 1055,
    starThresholds: [380, 720, 1150],
    objects: [
      coin("c1",  SW * 0.10, 150, 10),
      coin("c2",  SW * 0.22, 220, 10),
      coin("c3",  SW * 0.34, 300, 10),
      coin("c4",  SW * 0.50, 348, 10),
      coin("c5",  SW * 0.72, 360, 10),
      coin("c6",  SW * 0.90, 355, 10),
      // B1
      booster("b1", SW * 1.02, 352),
      coin("c7",  SW * 1.18, 410, 15),
      coin("c8",  SW * 1.36, 448, 15),
      // B2
      booster("b2", SW * 1.60, 448),
      coin("c9",  SW * 1.80, 520, 20),
      coin("c10", SW * 2.02, 535, 20),
      // B3
      booster("b3", SW * 2.26, 500),
      coin("c11", SW * 2.52, 555, 25),
      coin("c12", SW * 2.78, 540, 25),
      // B4
      booster("b4", SW * 3.04, 510),
      coin("c13", SW * 3.32, 560, 30),
      coin("c14", SW * 3.60, 538, 30),
      // B5
      booster("b5", SW * 3.88, 505),
      coin("c15", SW * 4.18, 550, 35),
      coin("c16", SW * 4.48, 525, 35),
      // B6
      booster("b6", SW * 4.76, 490),
      coin("c17", SW * 5.06, 535, 35),
      coin("c18", SW * 5.36, 500, 35),
      // B7
      booster("b7", SW * 5.64, 460),
      coin("c19", SW * 5.95, 495, 40),
      coin("c20", SW * 6.26, 455, 40),
      // B8
      booster("b8", SW * 6.55, 420),
      coin("c21", SW * 6.87, 455, 40),
      coin("c22", SW * 7.18, 400, 40),
      // B9 — final push
      booster("b9", SW * 7.45, 375),
      coin("c23", SW * 7.70, 390, 50),
      coin("c24", SW * 7.90, 320, 40),
      coin("c25", SW * 7.95, 200, 20),
    ],
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// INFINITE LEVEL
// ─────────────────────────────────────────────────────────────────────────────

export const INFINITE_LEVEL_CONFIG: LevelConfig = {
  id: INFINITE_LEVEL_ID,
  name: "Infinite Void",
  gravity: 730,
  maxVX: 620,
  maxVY: 920,
  starThresholds: [500, 1000, 2000],
  infinite: true,
  objects: [], // generated at runtime
};

/**
 * Generates a fresh random layout every call.
 * Boosters appear at plausible arc-peak intervals so the player can still
 * chain them with a well-timed launch — pure randomness would frustrate.
 */
export function generateInfiniteObjects(): Omit<LevelObject, "collected">[] {
  const objects: Omit<LevelObject, "collected">[] = [];
  const totalWorld = SW * 28; // very long world for infinite play
  let id = 0;

  // vx ≈ 620 * 0.636 ≈ 394 px/s
  // Natural booster interval: vx × (380/730 × 2) ≈ 394 × 1.04 ≈ 410px ≈ SW*1.05
  const boosterIntervalMin = SW * 0.85;
  const boosterIntervalMax = SW * 1.20;
  const coinValueBase = 10;

  let x = LAUNCH_PAD_X + SW * 0.25;
  let nextBoosterX = LAUNCH_PAD_X + SW * 0.90;
  let section = 0;

  while (x < totalWorld) {
    section++;
    const coinValue = coinValueBase + Math.floor(section / 3) * 5;

    // Scatter 1-3 coins near the current x
    const numCoins = Math.floor(Math.random() * 3) + 1;
    for (let i = 0; i < numCoins; i++) {
      const xOffset = i * SW * 0.18;
      // Height varies: lower near the arc baseline, occasionally high
      const h = 80 + Math.random() * 320;
      objects.push(coin(`c${id++}`, x + xOffset, h, coinValue));
    }

    x += SW * (0.35 + Math.random() * 0.30);

    // Place a booster at the expected arc-peak position
    if (x >= nextBoosterX) {
      const boosterH = 220 + Math.random() * 160; // 220–380px above ground
      objects.push(booster(`b${id++}`, x, boosterH));
      // Next booster is one boost-interval away
      nextBoosterX = x + boosterIntervalMin + Math.random() * (boosterIntervalMax - boosterIntervalMin);
      x += SW * 0.20;
    }

    x += SW * (0.20 + Math.random() * 0.15);
  }

  return objects;
}
