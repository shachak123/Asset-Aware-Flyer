export interface GameTheme {
  id: string;
  name: string;
  characterIcon: string;
  characterColor: string;
  characterGlow: string;
  skyTop: string;
  skyBottom: string;
  groundColor: string;
  groundLineColor: string;
  mountainColor: string;
  coinColor: string;
  coinIcon: string;
  boosterColor: string;
  boosterIcon: string;
  trailColor: string;
  launchPadColor: string;
  starColor: string;
}

export const themes: Record<string, GameTheme> = {
  space: {
    id: "space",
    name: "Space",
    characterIcon: "rocket",
    characterColor: "#7B61FF",
    characterGlow: "rgba(123,97,255,0.5)",
    skyTop: "#020218",
    skyBottom: "#0D0D35",
    groundColor: "#1A1A4A",
    groundLineColor: "#3A3A7A",
    mountainColor: "#0D0D2A",
    coinColor: "#FFD700",
    coinIcon: "star",
    boosterColor: "#FF6B35",
    boosterIcon: "flame",
    trailColor: "rgba(123,97,255,0.4)",
    launchPadColor: "#2A2A5A",
    starColor: "rgba(255,255,255,0.8)",
  },
  savanna: {
    id: "savanna",
    name: "Savanna",
    characterIcon: "navigate",
    characterColor: "#FF8C42",
    characterGlow: "rgba(255,140,66,0.5)",
    skyTop: "#FF6B35",
    skyBottom: "#FFB347",
    groundColor: "#8B6914",
    groundLineColor: "#A0832A",
    mountainColor: "#5C4A1E",
    coinColor: "#F7DC6F",
    coinIcon: "diamond",
    boosterColor: "#E74C3C",
    boosterIcon: "thunderstorm",
    trailColor: "rgba(255,140,66,0.4)",
    launchPadColor: "#6B4F12",
    starColor: "rgba(255,255,200,0.9)",
  },
  arctic: {
    id: "arctic",
    name: "Arctic",
    characterIcon: "snow",
    characterColor: "#00D4FF",
    characterGlow: "rgba(0,212,255,0.5)",
    skyTop: "#001F3F",
    skyBottom: "#003D7A",
    groundColor: "#E8F4FD",
    groundLineColor: "#B8D9F0",
    mountainColor: "#2C5F7A",
    coinColor: "#E8F4FD",
    coinIcon: "sparkles",
    boosterColor: "#00D4FF",
    boosterIcon: "flash",
    trailColor: "rgba(0,212,255,0.4)",
    launchPadColor: "#1A4A6A",
    starColor: "rgba(200,240,255,0.9)",
  },
};

export const themeList = Object.values(themes);

/**
 * APP_THEME is the single visual identity for this app.
 * To create a different-looking version of the game, create a new app
 * and change this one line to point to a different theme (or a new one).
 */
export const APP_THEME = themes.space;
