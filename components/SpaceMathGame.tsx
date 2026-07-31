"use client";

import Image from "next/image";
import {
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import { useShallow } from "zustand/react/shallow";
import {
  type AchievementStats,
  type DifficultyKey,
  type Problem,
  useGameStore
} from "@/store/useGameStore";
import {
  ACHIEVEMENTS,
  type AchievementDefinition,
  type TimedAnswerZone,
  claimAchievementPrize,
  getAchievementProgress,
  getUnlockedAchievements,
  isAchievementClaimed,
  isAchievementUnlocked,
  recordCorrectAnswer,
  recordMissionWin
} from "@/lib/achievements";

type ToneName = "tap" | "key" | "delete" | "empty" | "start" | "correct" | "wrong" | "win" | "lose";

type ToneStep = [frequency: number, duration: number, offset: number, oscillator: OscillatorType, volume: number];

const DIFFICULTIES: Record<DifficultyKey, { label: string; target: number }> = {
  easy: { label: "Легко", target: 10 },
  medium: { label: "Средне", target: 20 },
  hard: { label: "Сложно", target: 40 }
};

const ALL_TABLES = [2, 3, 4, 5, 6, 7, 8, 9] as const;
const MODE_FLIP_HALF_MS = 750;
const MODE_FLIP_SETTLE_MS = MODE_FLIP_HALF_MS * 2 + 40;
const TIMER_ZONE_MS = 4000;
const QUESTION_TIMER_MS = TIMER_ZONE_MS * 3;

const TONE_PATTERNS: Record<ToneName, ToneStep[]> = {
  tap: [[410, 0.05, 0, "sine", 0.018]],
  key: [[300, 0.045, 0, "sine", 0.018]],
  delete: [[220, 0.06, 0, "triangle", 0.02]],
  empty: [[170, 0.07, 0, "square", 0.015]],
  start: [[330, 0.1, 0, "sine", 0.025], [495, 0.12, 0.09, "sine", 0.026], [660, 0.15, 0.19, "sine", 0.026]],
  correct: [[523, 0.1, 0, "sine", 0.035], [659, 0.11, 0.08, "sine", 0.035], [784, 0.15, 0.16, "sine", 0.034]],
  wrong: [[190, 0.15, 0, "sawtooth", 0.026], [145, 0.18, 0.1, "sawtooth", 0.022]],
  win: [[523, 0.14, 0, "sine", 0.035], [659, 0.14, 0.12, "sine", 0.035], [784, 0.14, 0.24, "sine", 0.035], [1047, 0.28, 0.36, "sine", 0.035]],
  lose: [[330, 0.14, 0, "triangle", 0.025], [247, 0.2, 0.13, "triangle", 0.024]]
};

function vibrate(pattern: number | number[]) {
  window.navigator.vibrate?.(pattern);
}

function pseudoRandom(seed: number, index: number, salt: number) {
  const value = Math.sin(seed * 12.9898 + index * 78.233 + salt * 37.719) * 43758.5453;
  return value - Math.floor(value);
}

function SpeakerOnIcon() {
  return (
    <svg className="sound-icon sound-icon--on" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3 9v6h4l5 4V5L7 9H3Zm13.5 3A4.5 4.5 0 0 0 14 7.95v8.1A4.5 4.5 0 0 0 16.5 12Zm0-8.2v2.1A7 7 0 0 1 20 12a7 7 0 0 1-3.5 6.1v2.1A9 9 0 0 0 22 12a9 9 0 0 0-5.5-8.2Z" />
    </svg>
  );
}

function SpeakerOffIcon() {
  return (
    <svg className="sound-icon sound-icon--off" viewBox="0 0 24 24" aria-hidden="true">
      <path d="m4.3 3 16.7 16.7-1.4 1.4-3.3-3.3A9 9 0 0 1 14 19.9v-2.1c.3-.2.6-.4.9-.7L12 14.2V19l-5-4H3V9h2.8L2.9 6.1 4.3 3ZM12 5v4.2L8.7 5.9 12 3v2Zm4.5 2.9A7 7 0 0 1 20 14c0 .7-.1 1.4-.3 2l-1.7-1.7c0-.1 0-.2 0-.3 0-1.7-.8-3.2-2.1-4.1V7.9h.6Z" />
    </svg>
  );
}

function ExitIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M10 17v-3H3v-4h7V7l5 5-5 5Zm2-14h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7v-2h7V5h-7V3Z" />
    </svg>
  );
}

function DeleteIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M22 3H7c-.7 0-1.3.3-1.7.8L0 12l5.3 8.2c.4.5 1 .8 1.7.8h15V3Zm-3.4 12.2-1.4 1.4-3.2-3.2-3.2 3.2-1.4-1.4 3.2-3.2-3.2-3.2 1.4-1.4 3.2 3.2 3.2-3.2 1.4 1.4-3.2 3.2 3.2 3.2Z" />
    </svg>
  );
}

function ConfirmIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="m9.2 17.2-4.4-4.4-2 2L9.2 21 22 8.2l-2-2-10.8 11Z" />
    </svg>
  );
}

function BrandRocketIcon() {
  return (
    <svg className="brand-rocket" viewBox="-2 -2 68 68" aria-hidden="true">
      <defs>
        <linearGradient id="rocket-body" x1="20" y1="12" x2="45" y2="49" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fff" />
          <stop offset=".28" stopColor="var(--violet-2)" />
          <stop offset=".72" stopColor="var(--violet)" />
          <stop offset="1" stopColor="#4c3c9b" />
        </linearGradient>
        <linearGradient id="rocket-wing" x1="15" y1="36" x2="48" y2="52" gradientUnits="userSpaceOnUse">
          <stop stopColor="#e8ffff" />
          <stop offset=".42" stopColor="var(--cyan)" />
          <stop offset="1" stopColor="#319fba" />
        </linearGradient>
        <linearGradient id="rocket-flame" x1="32" y1="49" x2="32" y2="63" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fff4a8" />
          <stop offset=".38" stopColor="var(--orange)" />
          <stop offset="1" stopColor="#ff5578" stopOpacity=".15" />
        </linearGradient>
        <radialGradient id="rocket-window" cx="0" cy="0" r="1" gradientTransform="translate(29 25) rotate(49) scale(10)">
          <stop stopColor="#f2ffff" />
          <stop offset=".35" stopColor="var(--cyan)" />
          <stop offset="1" stopColor="#3f55b6" />
        </radialGradient>
      </defs>

      <g className="brand-rocket__ship" transform="rotate(45 32 32)">
        <path
          className="brand-rocket__flame brand-rocket__flame--outer"
          fill="url(#rocket-flame)"
          d="M25.5 49.3c-.8 5.8 1.6 10.7 6.5 14.2 4.9-3.5 7.3-8.4 6.5-14.2h-13Z"
        />
        <path
          className="brand-rocket__flame brand-rocket__flame--inner"
          fill="#fff7c8"
          d="M29 50.5c-.3 3.8.7 6.7 3 9 2.3-2.3 3.3-5.2 3-9h-6Z"
        />
        <path
          fill="url(#rocket-wing)"
          stroke="#d7ffff"
          strokeWidth="1.25"
          strokeLinejoin="round"
          d="M22.3 34.6c-5.6 3.4-8.6 8.9-8.4 15.4l12.8-4.4-4.4-11Zm19.4 0c5.6 3.4 8.6 8.9 8.4 15.4l-12.8-4.4 4.4-11Z"
        />
        <path
          fill="url(#rocket-body)"
          stroke="rgba(255,255,255,.88)"
          strokeWidth="1.45"
          strokeLinejoin="round"
          d="M32 3.8C23.4 11.5 19.2 22 19.8 34.9c.4 7 3 13.1 7.1 18.2h10.2c4.1-5.1 6.7-11.2 7.1-18.2C44.8 22 40.6 11.5 32 3.8Z"
        />
        <path
          fill="rgba(255,255,255,.3)"
          d="M31.7 7.8c-4.7 6.5-7.2 14.7-7 24.8.1 5.2 1.5 10 4.1 14.3-1.3-9.9-.2-25.2 2.9-39.1Z"
        />
        <path
          fill="none"
          stroke="rgba(17,20,65,.35)"
          strokeWidth="1"
          d="M20.2 35.7h23.6M25.7 48.8h12.6"
        />
        <circle cx="32" cy="25.7" r="8.2" fill="rgba(12,18,59,.6)" stroke="rgba(255,255,255,.9)" strokeWidth="1.4" />
        <circle cx="32" cy="25.7" r="5.9" fill="url(#rocket-window)" />
        <ellipse cx="29.8" cy="23.6" rx="2.3" ry="1.5" fill="rgba(255,255,255,.8)" transform="rotate(-28 29.8 23.6)" />
        <path fill="var(--cyan)" d="M28.5 49h7l-1.1 4.1h-4.8L28.5 49Z" />
        <circle cx="25.2" cy="40.4" r=".9" fill="rgba(255,255,255,.72)" />
        <circle cx="38.8" cy="40.4" r=".9" fill="rgba(255,255,255,.72)" />
      </g>
    </svg>
  );
}

export default function SpaceMathGame() {
  const {
    mode,
    screen,
    difficulty,
    selectedTables,
    viewerTable,
    sound,
    timedMode,
    lives,
    streak,
    answer,
    current,
    locked,
    resultWon,
    resultCorrect,
    achievementStats,
    setMode,
    setScreen,
    setDifficulty,
    setSelectedTables,
    setViewerTable,
    setSound,
    setTimedMode,
    setLives,
    setStreak,
    setAnswer,
    setCurrent,
    setLocked,
    setResultWon,
    setResultCorrect,
    setAchievementStats
  } = useGameStore(useShallow((state) => ({
    mode: state.mode,
    screen: state.screen,
    difficulty: state.difficulty,
    selectedTables: state.selectedTables,
    viewerTable: state.viewerTable,
    sound: state.sound,
    timedMode: state.timedMode,
    lives: state.lives,
    streak: state.streak,
    answer: state.answer,
    current: state.current,
    locked: state.locked,
    resultWon: state.resultWon,
    resultCorrect: state.resultCorrect,
    achievementStats: state.achievementStats,
    setMode: state.setMode,
    setScreen: state.setScreen,
    setDifficulty: state.setDifficulty,
    setSelectedTables: state.setSelectedTables,
    setViewerTable: state.setViewerTable,
    setSound: state.setSound,
    setTimedMode: state.setTimedMode,
    setLives: state.setLives,
    setStreak: state.setStreak,
    setAnswer: state.setAnswer,
    setCurrent: state.setCurrent,
    setLocked: state.setLocked,
    setResultWon: state.setResultWon,
    setResultCorrect: state.setResultCorrect,
    setAchievementStats: state.setAchievementStats
  })));
  const [feedback, setFeedback] = useState("Набери ответ на клавиатуре");
  const [feedbackKind, setFeedbackKind] = useState<"" | "is-good" | "is-bad">("");
  const [questionState, setQuestionState] = useState<"" | "is-correct" | "is-wrong">("");
  const [toast, setToast] = useState("");
  const [toastVisible, setToastVisible] = useState(false);
  const [flashKind, setFlashKind] = useState<"" | "good" | "bad">("");
  const [confettiSeed, setConfettiSeed] = useState(0);
  const [heroAnimating, setHeroAnimating] = useState(false);
  const [modeFlipPhase, setModeFlipPhase] = useState<"idle" | "out" | "in">("idle");
  const [soundAnimating, setSoundAnimating] = useState(false);
  const [achievementsOpen, setAchievementsOpen] = useState(false);
  const [selectedAchievement, setSelectedAchievement] = useState<AchievementDefinition | null>(null);
  const [achievementCelebration, setAchievementCelebration] = useState<AchievementDefinition | null>(null);
  const [questionTimeLeft, setQuestionTimeLeft] = useState(QUESTION_TIMER_MS);

  const deckRef = useRef<Problem[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const timersRef = useRef<number[]>([]);
  const lastTableTapRef = useRef({ number: 0, time: 0 });
  const lastHeroTapRef = useRef(0);
  const achievementQueueRef = useRef<AchievementDefinition[]>([]);
  const questionStartedAtRef = useRef<number | null>(null);

  const later = useCallback((callback: () => void, delay: number) => {
    const timer = window.setTimeout(callback, delay);
    timersRef.current.push(timer);
    return timer;
  }, []);

  useEffect(() => {
    const hydrateStore = async () => {
      try {
        if (!window.localStorage.getItem("calc-dima-game")) {
          const savedDifficulty = window.localStorage.getItem("calcDimaDifficulty") as DifficultyKey | null;
          const savedMode = window.localStorage.getItem("calcDimaMode");
          const savedTables = JSON.parse(window.localStorage.getItem("calcDimaTables") ?? "[]") as number[];
          const validTables = savedTables.map(Number).filter((number) => ALL_TABLES.includes(number as (typeof ALL_TABLES)[number]));
          const savedViewerTable = Number(window.localStorage.getItem("calcDimaViewerTable") ?? "2");
          useGameStore.setState({
            difficulty: savedDifficulty && DIFFICULTIES[savedDifficulty] ? savedDifficulty : "easy",
            mode: savedMode === "division" ? "division" : "multiplication",
            selectedTables: validTables.length ? validTables : [...ALL_TABLES],
            viewerTable: ALL_TABLES.includes(savedViewerTable as (typeof ALL_TABLES)[number]) ? savedViewerTable : 2,
            sound: window.localStorage.getItem("calcDimaSound") !== "off"
          });
        }
        await useGameStore.persist.rehydrate();
      } catch {
        // Defaults keep the game usable when storage is unavailable.
      }
    };
    void hydrateStore();
  }, []);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      audioContextRef.current?.close().catch(() => undefined);
    };
  }, []);

  const sortedTables = useMemo(
    () => [...selectedTables].sort((a, b) => a - b),
    [selectedTables]
  );

  const modeCopy = mode === "multiplication"
    ? {
        eyebrow: "Миссия начинается",
        title: "Покори умножение!",
        description: "Выбери режим и отправляй ракету к новой планете.",
        symbol: "×",
        tablesTitle: "Какие таблицы?",
        doubleTap: "Двойной тап — перейти к делению"
      }
    : {
        eyebrow: "Миссия деления",
        title: "Покори деление!",
        description: "Дели без остатка и прокладывай новый космический маршрут.",
        symbol: "÷",
        tablesTitle: "Какие делители?",
        doubleTap: "Двойной тап — вернуться к умножению"
      };

  const target = DIFFICULTIES[difficulty].target;
  const progress = Math.min(100, (streak / target) * 100);
  const unlockedAchievements = useMemo(
    () => getUnlockedAchievements(achievementStats),
    [achievementStats]
  );
  const timerZone = questionTimeLeft > TIMER_ZONE_MS * 2
    ? "green"
    : questionTimeLeft > TIMER_ZONE_MS
      ? "yellow"
      : "gray";
  const timerProgress = Math.max(0, Math.min(100, (questionTimeLeft / QUESTION_TIMER_MS) * 100));

  const formatTables = useCallback((tables = sortedTables) => {
    if (tables.length === ALL_TABLES.length) return "2–9";
    if (tables.length <= 4) return tables.join(", ");
    return `${tables.slice(0, 3).join(", ")} +${tables.length - 3}`;
  }, [sortedTables]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    setToastVisible(true);
    later(() => setToastVisible(false), 1700);
  }, [later]);

  const playTone = useCallback((name: ToneName, force = false) => {
    if (!sound && !force) return;
    const AudioContextClass = window.AudioContext
      ?? (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const context = audioContextRef.current ?? new AudioContextClass();
    audioContextRef.current = context;
    if (context.state === "suspended") void context.resume();

    TONE_PATTERNS[name].forEach(([frequency, duration, offset, oscillatorType, volume]) => {
      const start = context.currentTime + offset;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = oscillatorType;
      oscillator.frequency.setValueAtTime(frequency, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(start);
      oscillator.stop(start + duration + 0.03);
    });
  }, [sound]);

  const updateAchievementProgress = useCallback((
    update: (stats: AchievementStats) => AchievementStats
  ) => {
    const previousStats = useGameStore.getState().achievementStats;
    const previouslyUnlocked = new Set(
      getUnlockedAchievements(previousStats).map((achievement) => achievement.id)
    );
    const nextStats = update(previousStats);
    setAchievementStats(nextStats);

    const newlyUnlocked = ACHIEVEMENTS.filter((achievement) => (
      isAchievementUnlocked(achievement, nextStats)
      && !previouslyUnlocked.has(achievement.id)
    ));
    if (!newlyUnlocked.length) return;

    setAchievementCelebration((activeAchievement) => {
      if (activeAchievement) {
        achievementQueueRef.current.push(...newlyUnlocked);
        return activeAchievement;
      }
      const [firstAchievement, ...queuedAchievements] = newlyUnlocked;
      achievementQueueRef.current.push(...queuedAchievements);
      return firstAchievement;
    });
  }, [setAchievementStats]);

  const dismissAchievementCelebration = useCallback(() => {
    setAchievementCelebration(achievementQueueRef.current.shift() ?? null);
  }, []);

  const claimSelectedPrize = useCallback(() => {
    if (!selectedAchievement) return;
    const currentStats = useGameStore.getState().achievementStats;
    if (
      !isAchievementUnlocked(selectedAchievement, currentStats)
      || isAchievementClaimed(selectedAchievement, currentStats)
    ) return;

    setAchievementStats(claimAchievementPrize(currentStats, selectedAchievement.id));
    playTone("correct");
    vibrate([20, 30, 20]);
    showToast("Приз отмечен как полученный!");
  }, [playTone, selectedAchievement, setAchievementStats, showToast]);

  const makeDeck = useCallback(() => {
    const nextDeck: Problem[] = [];
    sortedTables.forEach((table) => {
      for (let factor = 2; factor <= 9; factor += 1) {
        nextDeck.push(mode === "multiplication"
          ? { left: table, right: factor, answer: table * factor, operator: "×" }
          : { left: table * factor, right: table, answer: factor, operator: "÷" });
      }
    });
    for (let index = nextDeck.length - 1; index > 0; index -= 1) {
      const randomIndex = Math.floor(Math.random() * (index + 1));
      [nextDeck[index], nextDeck[randomIndex]] = [nextDeck[randomIndex], nextDeck[index]];
    }
    return nextDeck;
  }, [mode, sortedTables]);

  const nextQuestion = useCallback(() => {
    if (!deckRef.current.length) deckRef.current = makeDeck();
    const problem = deckRef.current.pop() ?? null;
    setCurrent(problem);
    setAnswer("");
    setLocked(false);
    setFeedback("Набери ответ на клавиатуре");
    setFeedbackKind("");
    setQuestionState("");
    setQuestionTimeLeft(QUESTION_TIMER_MS);
  }, [makeDeck, setAnswer, setCurrent, setLocked]);

  const startGame = useCallback(() => {
    deckRef.current = makeDeck();
    setLives(3);
    setStreak(0);
    setAnswer("");
    setLocked(false);
    setResultCorrect(0);
    setScreen("game");
    nextQuestion();
    playTone("start");
  }, [makeDeck, nextQuestion, playTone, setAnswer, setLives, setLocked, setResultCorrect, setScreen, setStreak]);

  const finishGame = useCallback((won: boolean, correct: number) => {
    setResultWon(won);
    setResultCorrect(correct);
    setScreen("result");
    playTone(won ? "win" : "lose");
    if (won) {
      updateAchievementProgress((stats) => recordMissionWin(stats, {
        mode,
        difficulty,
        perfect: lives === 3,
        timedMode
      }));
      setConfettiSeed((seed) => seed + 1);
    }
  }, [difficulty, lives, mode, playTone, setResultCorrect, setResultWon, setScreen, timedMode, updateAchievementProgress]);

  const submitAnswer = useCallback(() => {
    if (locked || !current) return;
    if (!answer) {
      showToast("Сначала набери ответ");
      playTone("empty");
      return;
    }

    setLocked(true);
    const numericAnswer = Number(answer);
    if (numericAnswer === current.answer) {
      const nextStreak = streak + 1;
      const answerTime = questionStartedAtRef.current === null
        ? QUESTION_TIMER_MS
        : performance.now() - questionStartedAtRef.current;
      const timedZone: TimedAnswerZone | null = !timedMode
        ? null
        : answerTime <= TIMER_ZONE_MS
          ? "green"
          : answerTime <= TIMER_ZONE_MS * 2
            ? "yellow"
            : "gray";
      const practicedTable = mode === "multiplication" ? current.left : current.right;
      updateAchievementProgress((stats) => recordCorrectAnswer(stats, {
        mode,
        table: practicedTable,
        streak: nextStreak,
        timedZone
      }));
      setStreak(nextStreak);
      setResultCorrect(nextStreak);
      setFeedback("Верно! Ракета летит дальше");
      setFeedbackKind("is-good");
      setQuestionState("is-correct");
      setFlashKind("good");
      setConfettiSeed((seed) => seed + 1);
      playTone("correct");
      vibrate([18, 25, 18]);
      later(() => setFlashKind(""), 620);
      if (nextStreak >= target) later(() => finishGame(true, nextStreak), 760);
      else later(nextQuestion, 680);
      return;
    }

    const nextLives = lives - 1;
    setLives(nextLives);
    setStreak(0);
    setFeedback(`Правильный ответ: ${current.answer}`);
    setFeedbackKind("is-bad");
    setQuestionState("is-wrong");
    setFlashKind("bad");
    playTone("wrong");
    vibrate([55, 35, 70]);
    later(() => setFlashKind(""), 620);
    if (nextLives <= 0) later(() => finishGame(false, 0), 980);
    else later(nextQuestion, 980);
  }, [answer, current, finishGame, later, lives, locked, mode, nextQuestion, playTone, setLives, setLocked, setResultCorrect, setStreak, showToast, streak, target, timedMode, updateAchievementProgress]);

  const appendDigit = useCallback((digit: string) => {
    if (locked) return;
    if (answer.length >= 2) {
      playTone("empty");
      showToast("Ответ уже состоит из двух цифр");
      return;
    }
    setAnswer((value) => value === "0" ? digit : `${value}${digit}`);
    playTone("key");
    vibrate(6);
  }, [answer.length, locked, playTone, setAnswer, showToast]);

  const deleteDigit = useCallback(() => {
    if (locked) return;
    setAnswer((value) => value.slice(0, -1));
    playTone("delete");
    vibrate(6);
  }, [locked, playTone, setAnswer]);

  useEffect(() => {
    if (
      screen !== "game"
      || !current
      || locked
      || !timedMode
      || achievementsOpen
      || achievementCelebration
    ) {
      questionStartedAtRef.current = null;
      return;
    }

    questionStartedAtRef.current = performance.now();
    const timer = window.setInterval(() => {
      if (questionStartedAtRef.current === null) return;
      const elapsed = performance.now() - questionStartedAtRef.current;
      const remaining = Math.max(0, QUESTION_TIMER_MS - elapsed);
      setQuestionTimeLeft(remaining);
      if (remaining <= 0) window.clearInterval(timer);
    }, 50);

    return () => window.clearInterval(timer);
  }, [achievementCelebration, achievementsOpen, current, locked, screen, timedMode]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (achievementCelebration) {
        if (event.key === "Escape") dismissAchievementCelebration();
        return;
      }
      if (achievementsOpen) {
        if (event.key === "Escape") {
          if (selectedAchievement) setSelectedAchievement(null);
          else setAchievementsOpen(false);
        }
        return;
      }
      if (screen !== "game") return;
      if (/^[0-9]$/.test(event.key)) {
        event.preventDefault();
        appendDigit(event.key);
      } else if (event.key === "Backspace" || event.key === "Delete") {
        event.preventDefault();
        deleteDigit();
      } else if (event.key === "Enter") {
        event.preventDefault();
        submitAnswer();
      } else if (event.key === "Escape") {
        setLocked(true);
        setScreen("menu");
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [achievementCelebration, achievementsOpen, appendDigit, deleteDigit, dismissAchievementCelebration, screen, selectedAchievement, setLocked, setScreen, submitAnswer]);

  const chooseDifficulty = (key: DifficultyKey) => {
    setDifficulty(key);
    playTone("tap");
    vibrate(10);
  };

  const toggleTable = (number: number) => {
    const nextTables = new Set(selectedTables);
    if (nextTables.has(number)) {
      if (nextTables.size === 1) {
        showToast("Нужно оставить хотя бы одну таблицу");
        playTone("empty");
        return;
      }
      nextTables.delete(number);
    } else {
      nextTables.add(number);
    }
    setSelectedTables([...nextTables].sort((a, b) => a - b));
    playTone("tap");
    vibrate(8);
  };

  const selectOnlyTable = (number: number) => {
    setSelectedTables([number]);
    showToast(mode === "multiplication"
      ? `Тренируем только таблицу на ${number}`
      : `Тренируем только деление на ${number}`);
    playTone("tap");
    vibrate([12, 24, 12]);
  };

  const handleTableTap = (number: number, now: number) => {
    const lastTap = lastTableTapRef.current;
    const isDoubleTap = lastTap.number === number && now - lastTap.time <= 360;
    lastTableTapRef.current = isDoubleTap ? { number: 0, time: 0 } : { number, time: now };
    if (isDoubleTap) selectOnlyTable(number);
    else toggleTable(number);
  };

  const toggleAllTables = () => {
    const nextTables = selectedTables.length === ALL_TABLES.length ? [2] : [...ALL_TABLES];
    setSelectedTables(nextTables);
    playTone("tap");
    vibrate(8);
  };

  const switchOperationMode = () => {
    if (modeFlipPhase !== "idle") return;

    const nextMode = mode === "multiplication" ? "division" : "multiplication";
    const announceSwitch = () => {
      showToast(nextMode === "division" ? "Открыта миссия деления!" : "Возвращаемся к умножению!");
    };
    const finishSwitch = () => {
      setMode(nextMode);
      setScreen("menu");
    };

    playTone("start");
    vibrate([20, 40, 20]);

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finishSwitch();
      announceSwitch();
      return;
    }

    setHeroAnimating(false);
    setModeFlipPhase("out");
    later(() => {
      finishSwitch();
      setModeFlipPhase("in");
    }, MODE_FLIP_HALF_MS);
    later(() => {
      setModeFlipPhase("idle");
      announceSwitch();
    }, MODE_FLIP_SETTLE_MS);
  };

  const activateHero = (now: number) => {
    setHeroAnimating(false);
    window.requestAnimationFrame(() => setHeroAnimating(true));
    later(() => setHeroAnimating(false), 950);
    const isDoubleTap = now - lastHeroTapRef.current <= 420;
    lastHeroTapRef.current = isDoubleTap ? 0 : now;
    if (isDoubleTap) switchOperationMode();
    else {
      playTone("start");
      vibrate([18, 28, 18]);
      showToast(mode === "multiplication"
        ? "Планета умножения заряжена!"
        : "Планета деления заряжена!");
    }
  };

  const handleHeroKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    activateHero(event.timeStamp);
  };

  const toggleSound = () => {
    const nextSound = !sound;
    setSound(nextSound);
    setSoundAnimating(false);
    window.requestAnimationFrame(() => setSoundAnimating(true));
    later(() => setSoundAnimating(false), 420);
    vibrate(12);
    if (nextSound) playTone("tap", true);
  };

  const toggleTimedMode = () => {
    const nextTimedMode = !timedMode;
    setTimedMode(nextTimedMode);
    playTone("tap");
    vibrate(10);
    showToast(nextTimedMode
      ? "Режим на время включён: 12 секунд"
      : "Режим на время выключен");
  };

  const selectViewerTable = (number: number) => {
    setViewerTable(number);
    playTone("tap");
  };

  const facts = useMemo(() => Array.from({ length: 10 }, (_, index) => {
    const factor = index + 1;
    return mode === "multiplication"
      ? { expression: `${factor} × ${viewerTable}`, result: factor * viewerTable }
      : { expression: `${factor * viewerTable} ÷ ${viewerTable}`, result: factor };
  }), [mode, viewerTable]);

  const selectionSummary = selectedTables.length === ALL_TABLES.length
    ? mode === "multiplication"
      ? "Выбраны все таблицы от 2 до 9"
      : "Выбраны все делители от 2 до 9"
    : mode === "multiplication"
      ? `В игре: ${sortedTables.map((number) => `на ${number}`).join(", ")}`
      : `Делим на: ${sortedTables.join(", ")}`;

  const confettiPieces = useMemo(() => {
    if (!confettiSeed) return [];
    const colors = ["#72f0ba", "#66e9ff", "#c1adff", "#ffbd6b", "#ff70ae"];
    return Array.from({ length: 24 }, (_, index) => ({
      id: `${confettiSeed}-${index}`,
      color: colors[index % colors.length],
      left: `${45 + pseudoRandom(confettiSeed, index, 1) * 10}%`,
      top: `${30 + pseudoRandom(confettiSeed, index, 2) * 8}%`,
      drift: `${(pseudoRandom(confettiSeed, index, 3) - 0.5) * 260}px`,
      fall: `${130 + pseudoRandom(confettiSeed, index, 4) * 240}px`,
      spin: `${(pseudoRandom(confettiSeed, index, 5) - 0.5) * 900}deg`,
      delay: `${pseudoRandom(confettiSeed, index, 6) * 80}ms`
    }));
  }, [confettiSeed]);

  const gameModeLabel = mode === "multiplication" ? "Умножение" : "Деление";
  const claimedAchievementsCount = ACHIEVEMENTS.filter((achievement) => (
    isAchievementClaimed(achievement, achievementStats)
  )).length;
  const selectedAchievementProgress = selectedAchievement
    ? getAchievementProgress(selectedAchievement, achievementStats)
    : undefined;
  const selectedAchievementUnlocked = selectedAchievement
    ? isAchievementUnlocked(selectedAchievement, achievementStats)
    : false;
  const selectedAchievementClaimed = selectedAchievement
    ? isAchievementClaimed(selectedAchievement, achievementStats)
    : false;
  const timerZoneLabel = timerZone === "green"
    ? "Быстрый ответ"
    : timerZone === "yellow"
      ? "Хороший темп"
      : "Спокойно, подумай";

  return (
    <>
      <div className="space" aria-hidden="true">
        <div className="nebula nebula--one" />
        <div className="nebula nebula--two" />
      </div>

      <div className="app" data-mode={mode}>
        <header className="app-header">
          <div className="brand" aria-label="Calc Dima">
            <div className="brand__mark" aria-hidden="true">
              <BrandRocketIcon />
            </div>
            <div className="brand__copy">
              <div className="brand__name">Calc Dima</div>
              <div className="brand__tag">{gameModeLabel.toLowerCase()} в космосе</div>
            </div>
          </div>

          <div className="header-actions">
            <button
              className={`icon-button${sound ? "" : " is-muted"}${soundAnimating ? " is-toggling" : ""}`}
              id="sound-button"
              type="button"
              aria-label={sound ? "Выключить звук" : "Включить звук"}
              aria-pressed={sound}
              onClick={toggleSound}
            >
              <SpeakerOnIcon />
              <SpeakerOffIcon />
            </button>
            {screen !== "menu" && screen !== "result" && (
              <button
                className="nav-button"
                type="button"
                aria-label={screen === "tables" ? "Вернуться в главное меню" : "Выйти в главное меню"}
                onClick={() => {
                  setLocked(true);
                  setScreen("menu");
                  playTone("tap");
                }}
              >
                <ExitIcon />
                <span>{screen === "tables" ? "Назад" : "Выйти"}</span>
              </button>
            )}
          </div>
        </header>

        <main className={`viewport${modeFlipPhase === "idle" ? "" : ` is-mode-flipping-${modeFlipPhase}`}`}>
          <section className={`screen menu-screen${screen === "menu" ? " is-active" : ""}`} aria-labelledby="menu-title">
            <div
              className={`hero${heroAnimating ? " is-launching" : ""}`}
              role="button"
              tabIndex={0}
              aria-label={`${modeCopy.title}. ${modeCopy.doubleTap}`}
              onClick={(event) => activateHero(event.timeStamp)}
              onKeyDown={handleHeroKeyDown}
            >
              <div className="hero__planet" aria-hidden="true"><span>{modeCopy.symbol}</span></div>
              <div className="hero__copy">
                <div className="hero__eyebrow">{modeCopy.eyebrow}</div>
                <h1 id="menu-title">{modeCopy.title}</h1>
                <p>{modeCopy.description}</p>
                <span className="mode-switch-hint select-none">{modeCopy.doubleTap}</span>
              </div>
            </div>

            <section className="option-card" aria-labelledby="difficulty-title">
              <div className="option-head">
                <div className="option-title" id="difficulty-title"><span className="option-title__icon">⚡</span> Сложность</div>
                <div className="option-hint">правильных подряд</div>
              </div>
              <div className="difficulty-grid">
                {(Object.keys(DIFFICULTIES) as DifficultyKey[]).map((key) => (
                  <button
                    className="difficulty-button"
                    type="button"
                    key={key}
                    aria-pressed={difficulty === key}
                    onClick={() => chooseDifficulty(key)}
                  >
                    <strong>{DIFFICULTIES[key].label}</strong>
                    <span>{DIFFICULTIES[key].target} ответов</span>
                  </button>
                ))}
              </div>
            </section>

            <section className={`timed-mode-card${timedMode ? " is-active" : ""}`} aria-labelledby="timed-mode-title">
              <div className="timed-mode-card__copy">
                <span className="timed-mode-card__icon" aria-hidden="true">⏱</span>
                <span>
                  <strong id="timed-mode-title">Режим на время</strong>
                  <small>{timedMode ? "12 секунд · по 4 секунды на зону" : "Без таймера по умолчанию"}</small>
                </span>
              </div>
              <button
                className="timed-mode-switch"
                type="button"
                role="switch"
                aria-checked={timedMode}
                aria-label={timedMode ? "Выключить режим на время" : "Включить режим на время"}
                onClick={toggleTimedMode}
              >
                <span />
              </button>
            </section>

            <section className="option-card" aria-labelledby="tables-title">
              <div className="option-head">
                <div className="option-title" id="tables-title"><span className="option-title__icon">{modeCopy.symbol}</span> {modeCopy.tablesTitle}</div>
                <button className="select-all" type="button" onClick={toggleAllTables}>
                  {selectedTables.length === ALL_TABLES.length ? "Только 2" : "Выбрать все"}
                </button>
              </div>
              <div className="tables-picker" aria-label={mode === "multiplication" ? "Выбор таблиц умножения" : "Выбор таблиц деления"}>
                {ALL_TABLES.map((number) => (
                  <button
                    className="table-chip"
                    type="button"
                    key={number}
                    aria-pressed={selectedTables.includes(number)}
                    aria-label={`${mode === "multiplication" ? "Таблица умножения на" : "Деление на"} ${number}. Двойное нажатие выбирает только эту таблицу`}
                    onClick={(event) => handleTableTap(number, event.timeStamp)}
                  >
                    {number}
                  </button>
                ))}
              </div>
              <div className="selection-summary" aria-live="polite">{selectionSummary}</div>
            </section>

            <div className="menu-orbit">
              <div className="menu-orbit__path" aria-hidden="true" />
              <span className="menu-orbit__planet menu-orbit__planet--one" aria-hidden="true" />
              <span className="menu-orbit__planet menu-orbit__planet--two" aria-hidden="true" />
              <span className="menu-orbit__planet menu-orbit__planet--three" aria-hidden="true" />
              <span className="menu-orbit__rocket" aria-hidden="true">🚀</span>
              <button
                className="achievement-dock"
                type="button"
                aria-label={`Открыть ачивки. Получено ${unlockedAchievements.length} из ${ACHIEVEMENTS.length}`}
                onClick={() => {
                  setAchievementsOpen(true);
                  setSelectedAchievement(null);
                  playTone("tap");
                }}
              >
                <span className="achievement-dock__art" aria-hidden="true">
                  {ACHIEVEMENTS.slice(0, 3).map((achievement, index) => (
                    <Image
                      className={`achievement-dock__image achievement-dock__image--${index + 1}`}
                      src={achievement.image}
                      alt=""
                      width={44}
                      height={44}
                      key={achievement.id}
                    />
                  ))}
                </span>
                <span className="achievement-dock__copy">
                  <strong>Ачивки</strong>
                  <span>{unlockedAchievements.length} из {ACHIEVEMENTS.length} открыто</span>
                </span>
                <span className="achievement-dock__count" aria-hidden="true">{claimedAchievementsCount} ✓</span>
              </button>
            </div>

            <div className="menu-actions">
              <button className="primary-button" type="button" onClick={startGame}>🚀 Начать игру</button>
              <button className="secondary-button" type="button" onClick={() => { setScreen("tables"); playTone("tap"); }}>
                📚 Посмотреть все таблицы
              </button>
            </div>
            <footer className="made-for-dima">Сделано для Димы <span className="made-for-dima__heart" aria-hidden="true">♥</span></footer>
          </section>

          <section className={`screen game-screen${screen === "game" ? " is-active" : ""}`} aria-label={`${gameModeLabel}: игра`}>
            <div className="game-meta">
              <div className="meta-block">
                <div className="meta-label">{mode === "multiplication" ? "Таблицы" : "Делители"}</div>
                <div className="meta-value">{formatTables()}</div>
              </div>
              <div>
                <div className="meta-label meta-label--center">Энергия</div>
                <div className="lives" aria-label={`Осталось жизней: ${lives}`}>
                  {[0, 1, 2].map((index) => <span className={`crystal${index >= lives ? " is-lost" : ""}`} key={index} />)}
                </div>
              </div>
              <div className="meta-block meta-block--right">
                <div className="meta-label">Режим</div>
                <div className="meta-value">
                  {DIFFICULTIES[difficulty].label} · {target}{timedMode ? " · ⏱" : ""}
                </div>
              </div>
            </div>

            <div className="progress-shell">
              <div className="progress-copy"><span>Серия без ошибок</span><strong>{streak} / {target}</strong></div>
              <div className="progress-track" style={{ "--progress": `${progress}%` } as CSSProperties}>
                <div className="progress-fill" />
                <div className="progress-rocket" aria-hidden="true">🚀</div>
              </div>
            </div>

            <div className={`question-card ${questionState}`}>
              <div className="question-label">Реши пример · {gameModeLabel.toLowerCase()}</div>
              {timedMode && (
                <div
                  className={`question-timer is-${timerZone}`}
                  aria-label={`${timerZoneLabel}. Осталось ${(questionTimeLeft / 1000).toFixed(1)} секунды`}
                >
                  <div className="question-timer__copy">
                    <span>{timerZoneLabel}</span>
                    <strong>{(questionTimeLeft / 1000).toFixed(1)} с</strong>
                  </div>
                  <div className="question-timer__track" aria-hidden="true">
                    <div
                      className="question-timer__fill"
                      style={{ "--timer-progress": `${timerProgress}%` } as CSSProperties}
                    />
                  </div>
                </div>
              )}
              <div className="equation">
                <span>{current?.left ?? 4}</span>
                <span className="equation__times">{current?.operator ?? modeCopy.symbol}</span>
                <span>{current?.right ?? 8}</span>
              </div>
              <div className={`answer-display${answer ? "" : " is-empty"}`} aria-live="polite">{answer || "?"}</div>
              <div className={`feedback ${feedbackKind}`} aria-live="assertive">{feedback}</div>
            </div>

            <div className="keypad" aria-label="Калькуляторная клавиатура">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => (
                <button className="key" type="button" key={digit} disabled={locked} onClick={() => appendDigit(String(digit))}>{digit}</button>
              ))}
              <button className="key key--delete" type="button" disabled={locked} aria-label="Удалить последнюю цифру" onClick={deleteDigit}><DeleteIcon /></button>
              <button className="key" type="button" disabled={locked} onClick={() => appendDigit("0")}>0</button>
              <button className="key key--confirm" type="button" disabled={locked} aria-label="Проверить ответ" onClick={submitAnswer}><ConfirmIcon /></button>
            </div>
          </section>

          <section className={`screen tables-screen${screen === "tables" ? " is-active" : ""}`} aria-labelledby="viewer-title">
            <div className="viewer-intro">
              <div className="viewer-intro__eyebrow">Шпаргалка · {gameModeLabel.toLowerCase()}</div>
              <h2 id="viewer-title">Посмотреть таблицу</h2>
              <p>Нажми на число и изучай примеры.</p>
            </div>
            <div className="viewer-picker" aria-label="Выбор таблицы для просмотра">
              {ALL_TABLES.map((number) => (
                <button className="viewer-chip" type="button" key={number} aria-pressed={viewerTable === number} onClick={() => selectViewerTable(number)}>
                  {number}
                </button>
              ))}
            </div>
            <div className="table-view">
              <div className="table-view__title">
                <div className="table-view__badge">{viewerTable}</div>
                <div className="table-view__copy">
                  <strong>{mode === "multiplication" ? `Таблица на ${viewerTable}` : `Деление на ${viewerTable}`}</strong>
                  <span>от 1 до 10 · без остатка</span>
                </div>
              </div>
              <div className="facts-grid">
                {facts.map((fact, index) => (
                  <div className="fact is-highlight" key={fact.expression} style={{ animationDelay: `${index * 24}ms` }}>
                    <span>{fact.expression}</span> = <strong>{fact.result}</strong>
                  </div>
                ))}
              </div>
            </div>
            <footer className="made-for-dima">Сделано для Димы <span className="made-for-dima__heart" aria-hidden="true">♥</span></footer>
          </section>

          <section className={`screen result-screen${screen === "result" ? " is-active" : ""}`} aria-labelledby="result-title">
            <div className="result-orbit"><div className="result-emoji">{resultWon ? "🏆" : "🛰️"}</div></div>
            <div className="result-eyebrow">{resultWon ? "Миссия выполнена" : "Энергия закончилась"}</div>
            <h2 id="result-title">{resultWon ? "Победа!" : "Попробуем ещё?"}</h2>
            <p>
              {resultWon
                ? `Ты покорил ${mode === "multiplication" ? "умножение" : "деление без остатка"} и добрался до новой планеты.`
                : "Маршрут почти пройден. Перезаряди кристаллы и попробуй снова."}
            </p>
            <div className="result-stats">
              <div className="result-stat"><strong>{resultCorrect}</strong><span>правильных подряд</span></div>
              <div className="result-stat"><strong>{formatTables()}</strong><span>{mode === "multiplication" ? "таблицы" : "делители"} в игре</span></div>
            </div>
            <div className="result-actions">
              <button className="primary-button" type="button" onClick={startGame}>🔁 Играть ещё</button>
              <button className="secondary-button" type="button" onClick={() => setScreen("menu")}>Главное меню</button>
            </div>
            <footer className="made-for-dima">Сделано для Димы <span className="made-for-dima__heart" aria-hidden="true">♥</span></footer>
          </section>
        </main>
      </div>

      {achievementsOpen && (
        <div
          className="achievement-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="achievements-title"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setAchievementsOpen(false);
              setSelectedAchievement(null);
            }
          }}
        >
          <section className="achievement-panel">
            <header className="achievement-panel__header">
              <div>
                <span className="achievement-panel__eyebrow">Космическая коллекция</span>
                <h2 id="achievements-title">Ачивки Димы</h2>
                <p>{unlockedAchievements.length} открыто · {claimedAchievementsCount} призов получено</p>
              </div>
              <button
                className="achievement-close"
                type="button"
                aria-label="Закрыть ачивки"
                onClick={() => {
                  setAchievementsOpen(false);
                  setSelectedAchievement(null);
                }}
              >
                ×
              </button>
            </header>

            {selectedAchievement ? (
              <div className="achievement-detail">
                <button
                  className="achievement-back"
                  type="button"
                  onClick={() => setSelectedAchievement(null)}
                >
                  ← Все ачивки
                </button>
                <div className={`achievement-detail__image rarity-${selectedAchievement.rarity.toLowerCase()}`}>
                  <Image
                    src={selectedAchievement.image}
                    alt={`Значок ачивки «${selectedAchievement.title}»`}
                    width={220}
                    height={220}
                    priority
                  />
                  {selectedAchievementClaimed && (
                    <span className="achievement-check achievement-check--large" aria-label="Приз получен">✓</span>
                  )}
                </div>
                <span className="achievement-rarity">{selectedAchievement.rarity}</span>
                <h3>{selectedAchievement.title}</h3>
                <p className="achievement-detail__description">{selectedAchievement.description}</p>
                <div className="achievement-detail__reward">{selectedAchievement.reward} ₽</div>
                <div className="achievement-progress">
                  <div className="achievement-progress__copy">
                    <span>{selectedAchievementUnlocked ? "Достижение выполнено" : "Прогресс"}</span>
                    <strong>{selectedAchievementProgress?.current ?? 0} / {selectedAchievementProgress?.target ?? 1}</strong>
                  </div>
                  <div className="achievement-progress__track">
                    <span
                      style={{
                        "--achievement-progress": `${Math.min(
                          100,
                          ((selectedAchievementProgress?.current ?? 0)
                            / (selectedAchievementProgress?.target ?? 1)) * 100
                        )}%`
                      } as CSSProperties}
                    />
                  </div>
                </div>

                {selectedAchievementUnlocked ? (
                  <div className="achievement-congratulations">
                    <strong>Поздравляем!</strong>
                    <p>{selectedAchievement.congratulations}</p>
                    {selectedAchievementClaimed ? (
                      <div className="achievement-prize-received">
                        <span aria-hidden="true">✓</span>
                        Приз получен
                      </div>
                    ) : (
                      <>
                        <p className="achievement-parent-note">
                          Обратись к папе за получением приза.
                        </p>
                        <button
                          className="achievement-claim"
                          type="button"
                          onClick={claimSelectedPrize}
                        >
                          Приз получен
                        </button>
                      </>
                    )}
                  </div>
                ) : (
                  <p className="achievement-locked-note">Продолжай тренироваться — ачивка уже на горизонте!</p>
                )}
              </div>
            ) : (
              <div className="achievement-grid">
                {ACHIEVEMENTS.map((achievement) => {
                  const achievementProgress = getAchievementProgress(achievement, achievementStats);
                  const unlocked = isAchievementUnlocked(achievement, achievementStats);
                  const claimed = isAchievementClaimed(achievement, achievementStats);
                  const percent = Math.min(
                    100,
                    (achievementProgress.current / achievementProgress.target) * 100
                  );

                  return (
                    <button
                      className={`achievement-card${unlocked ? " is-unlocked" : " is-locked"}${claimed ? " is-claimed" : ""}`}
                      type="button"
                      key={achievement.id}
                      onClick={() => {
                        setSelectedAchievement(achievement);
                        playTone("tap");
                      }}
                    >
                      <span className="achievement-card__image">
                        <Image
                          src={achievement.image}
                          alt=""
                          width={84}
                          height={84}
                        />
                        {claimed && <span className="achievement-check" aria-hidden="true">✓</span>}
                      </span>
                      <span className="achievement-card__copy">
                        <span className="achievement-card__topline">
                          <span className="achievement-card__rarity">{achievement.rarity}</span>
                          <strong>{achievement.reward} ₽</strong>
                        </span>
                        <span className="achievement-card__title">{achievement.title}</span>
                        <span className="achievement-card__description">{achievement.description}</span>
                        <span className="achievement-card__progress">
                          <span style={{ "--achievement-progress": `${percent}%` } as CSSProperties} />
                        </span>
                        <span className="achievement-card__status">
                          {claimed
                            ? "✓ Приз получен"
                            : unlocked
                              ? "Открыта — забери приз"
                              : `${achievementProgress.current} / ${achievementProgress.target}`}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {achievementCelebration && (
        <div className="achievement-celebration" role="dialog" aria-modal="true" aria-labelledby="achievement-celebration-title">
          <div className="achievement-celebration__glow" aria-hidden="true" />
          <section className="achievement-celebration__card">
            <span className="achievement-celebration__eyebrow">Новая ачивка!</span>
            <Image
              src={achievementCelebration.image}
              alt={`Значок ачивки «${achievementCelebration.title}»`}
              width={210}
              height={210}
              priority
            />
            <h2 id="achievement-celebration-title">{achievementCelebration.title}</h2>
            <p>{achievementCelebration.congratulations}</p>
            <strong className="achievement-celebration__reward">Награда: {achievementCelebration.reward} ₽</strong>
            <p className="achievement-celebration__parent-note">Обратись к папе за получением приза.</p>
            <button
              className="achievement-celebration__button"
              type="button"
              onClick={dismissAchievementCelebration}
            >
              Отлично!
            </button>
          </section>
        </div>
      )}

      <div className="fx-layer" aria-hidden="true">
        {confettiPieces.map((piece) => (
          <i
            className="confetti"
            key={piece.id}
            style={{
              left: piece.left,
              top: piece.top,
              background: piece.color,
              animationDelay: piece.delay,
              "--drift": piece.drift,
              "--fall": piece.fall,
              "--spin": piece.spin
            } as CSSProperties}
          />
        ))}
      </div>
      <div className={`flash${flashKind ? ` is-${flashKind}` : ""}`} aria-hidden="true" />
      <div className={`toast${toastVisible ? " is-visible" : ""}`} role="status">{toast}</div>
    </>
  );
}
