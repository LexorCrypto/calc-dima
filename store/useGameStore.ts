import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type DifficultyKey = "easy" | "medium" | "hard";
export type OperationMode = "multiplication" | "division";
export type ScreenName = "menu" | "game" | "tables" | "result";

export type Problem = {
  left: number;
  right: number;
  answer: number;
  operator: "×" | "÷";
};

export type AchievementStats = {
  totalCorrect: number;
  multiplicationCorrect: number;
  divisionCorrect: number;
  timedCorrect: number;
  timedMultiplicationCorrect: number;
  timedDivisionCorrect: number;
  greenZoneCorrect: number;
  yellowZoneCorrect: number;
  grayZoneCorrect: number;
  bestStreak: number;
  bestTimedStreak: number;
  multiplicationWins: number;
  divisionWins: number;
  perfectWins: number;
  timedPerfectWins: number;
  multiplicationTables: number[];
  divisionTables: number[];
  timedMultiplicationTables: number[];
  timedDivisionTables: number[];
  hardMultiplicationWins: number;
  hardDivisionWins: number;
  hardTimedMultiplicationWins: number;
  hardTimedDivisionWins: number;
  claimedAchievementIds: string[];
};

export const createInitialAchievementStats = (): AchievementStats => ({
  totalCorrect: 0,
  multiplicationCorrect: 0,
  divisionCorrect: 0,
  timedCorrect: 0,
  timedMultiplicationCorrect: 0,
  timedDivisionCorrect: 0,
  greenZoneCorrect: 0,
  yellowZoneCorrect: 0,
  grayZoneCorrect: 0,
  bestStreak: 0,
  bestTimedStreak: 0,
  multiplicationWins: 0,
  divisionWins: 0,
  perfectWins: 0,
  timedPerfectWins: 0,
  multiplicationTables: [],
  divisionTables: [],
  timedMultiplicationTables: [],
  timedDivisionTables: [],
  hardMultiplicationWins: 0,
  hardDivisionWins: 0,
  hardTimedMultiplicationWins: 0,
  hardTimedDivisionWins: 0,
  claimedAchievementIds: []
});

type GameStore = {
  mode: OperationMode;
  screen: ScreenName;
  difficulty: DifficultyKey;
  selectedTables: number[];
  viewerTable: number;
  sound: boolean;
  timedMode: boolean;
  lives: number;
  streak: number;
  answer: string;
  current: Problem | null;
  locked: boolean;
  resultWon: boolean;
  resultCorrect: number;
  achievementStats: AchievementStats;
  setMode: (mode: OperationMode) => void;
  setScreen: (screen: ScreenName) => void;
  setDifficulty: (difficulty: DifficultyKey) => void;
  setSelectedTables: (tables: number[]) => void;
  setViewerTable: (table: number) => void;
  setSound: (sound: boolean) => void;
  setTimedMode: (timedMode: boolean) => void;
  setLives: (lives: number) => void;
  setStreak: (streak: number) => void;
  setAnswer: (answer: string | ((current: string) => string)) => void;
  setCurrent: (problem: Problem | null) => void;
  setLocked: (locked: boolean) => void;
  setResultWon: (won: boolean) => void;
  setResultCorrect: (correct: number) => void;
  setAchievementStats: (stats: AchievementStats) => void;
};

type PersistedGameState = Pick<
  GameStore,
  "mode" | "difficulty" | "selectedTables" | "viewerTable" | "sound" | "timedMode" | "achievementStats"
>;

export const useGameStore = create<GameStore>()(
  persist(
    (set) => ({
      mode: "multiplication",
      screen: "menu",
      difficulty: "easy",
      selectedTables: [2, 3, 4, 5, 6, 7, 8, 9],
      viewerTable: 2,
      sound: true,
      timedMode: false,
      lives: 3,
      streak: 0,
      answer: "",
      current: null,
      locked: false,
      resultWon: true,
      resultCorrect: 0,
      achievementStats: createInitialAchievementStats(),
      setMode: (mode) => set({ mode }),
      setScreen: (screen) => set({ screen }),
      setDifficulty: (difficulty) => set({ difficulty }),
      setSelectedTables: (selectedTables) => set({ selectedTables }),
      setViewerTable: (viewerTable) => set({ viewerTable }),
      setSound: (sound) => set({ sound }),
      setTimedMode: (timedMode) => set({ timedMode }),
      setLives: (lives) => set({ lives }),
      setStreak: (streak) => set({ streak }),
      setAnswer: (answer) => set((state) => ({
        answer: typeof answer === "function" ? answer(state.answer) : answer
      })),
      setCurrent: (current) => set({ current }),
      setLocked: (locked) => set({ locked }),
      setResultWon: (resultWon) => set({ resultWon }),
      setResultCorrect: (resultCorrect) => set({ resultCorrect }),
      setAchievementStats: (achievementStats) => set({ achievementStats })
    }),
    {
      name: "calc-dima-game",
      version: 1,
      storage: createJSONStorage(() => window.localStorage),
      skipHydration: true,
      partialize: (state): PersistedGameState => ({
        mode: state.mode,
        difficulty: state.difficulty,
        selectedTables: state.selectedTables,
        viewerTable: state.viewerTable,
        sound: state.sound,
        timedMode: state.timedMode,
        achievementStats: state.achievementStats
      }),
      merge: (persistedState, currentState) => {
        const storedState = persistedState as Partial<PersistedGameState>;
        return {
          ...currentState,
          ...storedState,
          achievementStats: {
            ...currentState.achievementStats,
            ...storedState.achievementStats
          }
        };
      }
    }
  )
);
