import { Dimensions } from "react-native";

const { width: SW, height: SH } = Dimensions.get("window");

export const WORLD_SCALE = 4;
export const WORLD_WIDTH = SW * WORLD_SCALE;
export const GROUND_OFFSET = 140;
export const GROUND_Y = SH - GROUND_OFFSET;

export const CHAR_SIZE = 44;
export const COIN_SIZE = 28;
export const BOOSTER_SIZE = 34;

export const GRAVITY = 750;
export const LAUNCH_PAD_X = 100;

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
  themeId: string;
  gravity: number;
  maxVX: number;
  maxVY: number;
  objects: Omit<LevelObject, "collected">[];
  starThresholds: [number, number, number];
}

function coin(
  id: string,
  x: number,
  y: number,
  value: number
): Omit<LevelObject, "collected"> {
  return { id, type: "coin", x, y, value };
}

function booster(
  id: string,
  x: number,
  y: number
): Omit<LevelObject, "collected"> {
  return { id, type: "booster", x, y, value: 0 };
}

export const LEVELS: LevelConfig[] = [
  {
    id: 1,
    name: "Liftoff",
    themeId: "space",
    gravity: 720,
    maxVX: 550,
    maxVY: 820,
    starThresholds: [400, 700, 1000],
    objects: [
      coin("c1", SW * 0.6, GROUND_Y - 120, 10),
      coin("c2", SW * 0.9, GROUND_Y - 200, 10),
      coin("c3", SW * 1.2, GROUND_Y - 160, 10),
      booster("b1", SW * 1.5, GROUND_Y - 250),
      coin("c4", SW * 1.8, GROUND_Y - 180, 20),
      coin("c5", SW * 2.1, GROUND_Y - 280, 20),
      coin("c6", SW * 2.4, GROUND_Y - 200, 20),
      booster("b2", SW * 2.7, GROUND_Y - 350),
      coin("c7", SW * 3.0, GROUND_Y - 280, 30),
      coin("c8", SW * 3.2, GROUND_Y - 180, 30),
      coin("c9", SW * 3.5, GROUND_Y - 120, 30),
    ],
  },
  {
    id: 2,
    name: "Sundown Run",
    themeId: "savanna",
    gravity: 680,
    maxVX: 600,
    maxVY: 880,
    starThresholds: [500, 800, 1200],
    objects: [
      coin("c1", SW * 0.5, GROUND_Y - 150, 10),
      coin("c2", SW * 0.8, GROUND_Y - 280, 15),
      booster("b1", SW * 1.1, GROUND_Y - 320),
      coin("c3", SW * 1.4, GROUND_Y - 400, 20),
      coin("c4", SW * 1.7, GROUND_Y - 300, 20),
      coin("c5", SW * 2.0, GROUND_Y - 200, 20),
      booster("b2", SW * 2.3, GROUND_Y - 280),
      coin("c6", SW * 2.6, GROUND_Y - 380, 30),
      coin("c7", SW * 2.9, GROUND_Y - 250, 30),
      booster("b3", SW * 3.2, GROUND_Y - 420),
      coin("c8", SW * 3.5, GROUND_Y - 350, 40),
    ],
  },
  {
    id: 3,
    name: "Blizzard Rush",
    themeId: "arctic",
    gravity: 800,
    maxVX: 650,
    maxVY: 950,
    starThresholds: [600, 1000, 1500],
    objects: [
      coin("c1", SW * 0.4, GROUND_Y - 100, 10),
      booster("b1", SW * 0.7, GROUND_Y - 180),
      coin("c2", SW * 1.0, GROUND_Y - 300, 20),
      coin("c3", SW * 1.2, GROUND_Y - 400, 20),
      coin("c4", SW * 1.5, GROUND_Y - 350, 20),
      booster("b2", SW * 1.8, GROUND_Y - 280),
      coin("c5", SW * 2.1, GROUND_Y - 450, 30),
      coin("c6", SW * 2.4, GROUND_Y - 380, 30),
      booster("b3", SW * 2.7, GROUND_Y - 300),
      coin("c7", SW * 3.0, GROUND_Y - 420, 40),
      coin("c8", SW * 3.2, GROUND_Y - 320, 40),
      coin("c9", SW * 3.5, GROUND_Y - 200, 50),
    ],
  },
];
