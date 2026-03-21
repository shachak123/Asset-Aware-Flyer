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
  purchasedItems: string[];
}

interface GameContextValue {
  progress: GameProgress;
  addCurrency: (amount: number) => void;
  completeLevel: (levelId: number, score: number, stars: number) => void;
  isLevelUnlocked: (levelId: number) => boolean;
  purchaseItem: (itemId: string, cost: number) => boolean;
  hasItem: (itemId: string) => boolean;
  resetProgress: () => void;
}

const defaultProgress: GameProgress = {
  currency: 0,
  levelsCompleted: {},
  highScores: {},
  unlockedThemes: ["space"],
  purchasedItems: [],
};

const GameContext = createContext<GameContextValue | null>(null);

const STORAGE_KEY = "@game_progress";

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [progress, setProgress] = useState<GameProgress>(defaultProgress);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((raw) => {
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          // Backfill purchasedItems for saves that predate the shop
          setProgress({ ...defaultProgress, ...parsed });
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

  const purchaseItem = useCallback(
    (itemId: string, cost: number): boolean => {
      if (progress.purchasedItems.includes(itemId)) return false;
      if (progress.currency < cost) return false;
      setProgress((prev) => {
        if (prev.purchasedItems.includes(itemId)) return prev;
        if (prev.currency < cost) return prev;
        const next: GameProgress = {
          ...prev,
          currency: prev.currency - cost,
          purchasedItems: [...prev.purchasedItems, itemId],
        };
        save(next);
        return next;
      });
      return true;
    },
    [progress.purchasedItems, progress.currency, save]
  );

  const hasItem = useCallback(
    (itemId: string) => progress.purchasedItems.includes(itemId),
    [progress.purchasedItems]
  );

  const resetProgress = useCallback(() => {
    setProgress(defaultProgress);
    AsyncStorage.removeItem(STORAGE_KEY);
  }, []);

  return (
    <GameContext.Provider
      value={{
        progress,
        addCurrency,
        completeLevel,
        isLevelUnlocked,
        purchaseItem,
        hasItem,
        resetProgress,
      }}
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
