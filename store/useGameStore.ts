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

type GameStore = {
  mode: OperationMode;
  screen: ScreenName;
  difficulty: DifficultyKey;
  selectedTables: number[];
  viewerTable: number;
  sound: boolean;
  lives: number;
  streak: number;
  answer: string;
  current: Problem | null;
  locked: boolean;
  resultWon: boolean;
  resultCorrect: number;
  setMode: (mode: OperationMode) => void;
  setScreen: (screen: ScreenName) => void;
  setDifficulty: (difficulty: DifficultyKey) => void;
  setSelectedTables: (tables: number[]) => void;
  setViewerTable: (table: number) => void;
  setSound: (sound: boolean) => void;
  setLives: (lives: number) => void;
  setStreak: (streak: number) => void;
  setAnswer: (answer: string | ((current: string) => string)) => void;
  setCurrent: (problem: Problem | null) => void;
  setLocked: (locked: boolean) => void;
  setResultWon: (won: boolean) => void;
  setResultCorrect: (correct: number) => void;
};

type PersistedGameState = Pick<
  GameStore,
  "mode" | "difficulty" | "selectedTables" | "viewerTable" | "sound"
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
      lives: 3,
      streak: 0,
      answer: "",
      current: null,
      locked: false,
      resultWon: true,
      resultCorrect: 0,
      setMode: (mode) => set({ mode }),
      setScreen: (screen) => set({ screen }),
      setDifficulty: (difficulty) => set({ difficulty }),
      setSelectedTables: (selectedTables) => set({ selectedTables }),
      setViewerTable: (viewerTable) => set({ viewerTable }),
      setSound: (sound) => set({ sound }),
      setLives: (lives) => set({ lives }),
      setStreak: (streak) => set({ streak }),
      setAnswer: (answer) => set((state) => ({
        answer: typeof answer === "function" ? answer(state.answer) : answer
      })),
      setCurrent: (current) => set({ current }),
      setLocked: (locked) => set({ locked }),
      setResultWon: (resultWon) => set({ resultWon }),
      setResultCorrect: (resultCorrect) => set({ resultCorrect })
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
        sound: state.sound
      })
    }
  )
);
