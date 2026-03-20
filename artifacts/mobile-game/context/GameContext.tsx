import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

interface GameProgress {
  currency: number;
  levelsCompleted: Record<number, number>;
  highScores: Record<number, number>;
  unlockedThemes: string[];
}

interface GameContextValue {
  progress: GameProgress;
  addCurrency: (amount: number) => void;
  completeLevel: (levelId: number, score: number, stars: number) => void;
  isLevelUnlocked: (levelId: number) => boolean;
  resetProgress: () => void;
}

const defaultProgress: GameProgress = {
  currency: 0,
  levelsCompleted: {},
  highScores: {},
  unlockedThemes: ["space"],
};

const GameContext = createContext<GameContextValue | null>(null);

const STORAGE_KEY = "@game_progress";

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [progress, setProgress] = useState<GameProgress>(defaultProgress);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((raw) => {
      if (raw) {
        try {
          setProgress(JSON.parse(raw));
        } catch {}
      }
    });
  }, []);

  const save = useCallback((p: GameProgress) => {
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  }, []);

  const addCurrency = useCallback(
    (amount: number) => {
      setProgress((prev) => {
        const next = { ...prev, currency: prev.currency + amount };
        save(next);
        return next;
      });
    },
    [save]
  );

  const completeLevel = useCallback(
    (levelId: number, score: number, stars: number) => {
      setProgress((prev) => {
        const prevStars = prev.levelsCompleted[levelId] ?? 0;
        const prevScore = prev.highScores[levelId] ?? 0;
        const next: GameProgress = {
          ...prev,
          levelsCompleted: {
            ...prev.levelsCompleted,
            [levelId]: Math.max(prevStars, stars),
          },
          highScores: {
            ...prev.highScores,
            [levelId]: Math.max(prevScore, score),
          },
        };
        save(next);
        return next;
      });
    },
    [save]
  );

  const isLevelUnlocked = useCallback(
    (levelId: number) => {
      if (levelId === 1) return true;
      return (progress.levelsCompleted[levelId - 1] ?? 0) > 0;
    },
    [progress]
  );

  const resetProgress = useCallback(() => {
    setProgress(defaultProgress);
    AsyncStorage.removeItem(STORAGE_KEY);
  }, []);

  return (
    <GameContext.Provider
      value={{ progress, addCurrency, completeLevel, isLevelUnlocked, resetProgress }}
    >
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error("useGame must be used inside GameProvider");
  return ctx;
}
