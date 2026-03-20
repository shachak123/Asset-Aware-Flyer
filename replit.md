# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   ├── api-server/         # Express API server
│   └── mobile-game/        # Expo React Native game: Launch & Fly
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts (single workspace package)
│   └── src/                # Individual .ts scripts
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## Mobile Game: Launch & Fly (`artifacts/mobile-game`)

Expo React Native game with asset-decoupled architecture. The game logic is fully separated from visual themes.

### Key Architecture

- **`themes/index.ts`** — All visual theme definitions (Space, Savanna, Arctic). Add new themes here without touching game logic.
- **`constants/levels.ts`** — Level configurations: which theme, object placements, physics parameters.
- **`context/GameContext.tsx`** — Global game state: currency, level progress, high scores (persisted with AsyncStorage).
- **`app/index.tsx`** — Home/level select screen.
- **`app/game.tsx`** — Game screen with full physics engine, collision detection, launch mechanic.

### Gameplay
1. Select a level from the home screen.
2. A power meter oscillates — tap at the right moment to launch the character.
3. The character flies through the world, collecting coins (currency) and hitting boosters (upward thrust).
4. Score is based on coins collected. 1-3 stars are awarded per level.
5. Completing a level unlocks the next one.

### Adding a New Theme
Add an entry to `themes/index.ts` following the `GameTheme` interface. Then reference the theme ID in a level in `constants/levels.ts`.

### Adding a New Level
Add an entry to the `LEVELS` array in `constants/levels.ts`. Specify a `themeId`, gravity, launch parameters, object positions, and star thresholds.
