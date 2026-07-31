import type { StaticImageData } from "next/image";
import firstSignalImage from "@/public/achievements/first-signal.png";
import starMultiplierImage from "@/public/achievements/star-multiplier.png";
import divisionMasterImage from "@/public/achievements/division-master.png";
import greenFlashImage from "@/public/achievements/green-flash.png";
import comboEngineImage from "@/public/achievements/combo-engine.png";
import multiplicationOrbitImage from "@/public/achievements/multiplication-orbit.png";
import divisionOrbitImage from "@/public/achievements/division-orbit.png";
import crystalShieldImage from "@/public/achievements/crystal-shield.png";
import galacticAtlasImage from "@/public/achievements/galactic-atlas.png";
import doubleCrownImage from "@/public/achievements/double-crown.png";
import type {
  AchievementStats,
  DifficultyKey,
  OperationMode
} from "@/store/useGameStore";

export type AchievementRarity = "Обычная" | "Редкая" | "Эпическая" | "Легендарная";

export type AchievementDefinition = {
  id: string;
  title: string;
  description: string;
  congratulations: string;
  rarity: AchievementRarity;
  reward: number;
  image: StaticImageData;
  progress: (stats: AchievementStats) => { current: number; target: number };
};

const capped = (current: number, target: number) => ({
  current: Math.min(current, target),
  target
});

const compoundProgress = (...ratios: number[]) => capped(
  Math.floor(Math.min(...ratios) * 100),
  100
);

export type TimedAnswerZone = "green" | "yellow" | "gray";

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: "first-signal",
    title: "Хроно-курсант",
    description: "Дай 50 правильных ответов в режиме на время.",
    congratulations: "Пятьдесят ответов под отсчёт — ты приручил космический хронометр!",
    rarity: "Обычная",
    reward: 100,
    image: firstSignalImage,
    progress: (stats) => capped(stats.timedCorrect, 50)
  },
  {
    id: "star-multiplier",
    title: "Звёздный множитель",
    description: "Реши 75 примеров на умножение в режиме на время.",
    congratulations: "Семьдесят пять быстрых умножений зажгли целое созвездие!",
    rarity: "Обычная",
    reward: 200,
    image: starMultiplierImage,
    progress: (stats) => capped(stats.timedMultiplicationCorrect, 75)
  },
  {
    id: "division-master",
    title: "Мастер деления",
    description: "Реши 75 примеров на деление в режиме на время.",
    congratulations: "Семьдесят пять делений под отсчёт — космические кристаллы разделены без остатка!",
    rarity: "Обычная",
    reward: 300,
    image: divisionMasterImage,
    progress: (stats) => capped(stats.timedDivisionCorrect, 75)
  },
  {
    id: "green-flash",
    title: "Зелёная вспышка",
    description: "Дай 60 правильных ответов за первые 4 секунды — в зелёной зоне.",
    congratulations: "Шестьдесят молниеносных ответов — ты быстрее звёздного света!",
    rarity: "Редкая",
    reward: 400,
    image: greenFlashImage,
    progress: (stats) => capped(stats.greenZoneCorrect, 60)
  },
  {
    id: "combo-engine",
    title: "Жёлтый навигатор",
    description: "Дай 50 правильных ответов с 4-й по 8-ю секунду — в жёлтой зоне.",
    congratulations: "Пятьдесят точных решений в жёлтой зоне — навигатор ведёт тебя без ошибок!",
    rarity: "Редкая",
    reward: 500,
    image: multiplicationOrbitImage,
    progress: (stats) => capped(stats.yellowZoneCorrect, 50)
  },
  {
    id: "multiplication-orbit",
    title: "Серая выдержка",
    description: "Дай 40 правильных ответов после 8-й секунды — в серой зоне.",
    congratulations: "Сорок ответов на последних секундах — твоя выдержка крепче метеорита!",
    rarity: "Эпическая",
    reward: 600,
    image: divisionOrbitImage,
    progress: (stats) => capped(stats.grayZoneCorrect, 40)
  },
  {
    id: "division-orbit",
    title: "Комбо-двигатель",
    description: "В режиме на время реши 30 примеров подряд без единой ошибки.",
    congratulations: "Тридцать быстрых ответов подряд — комбо-двигатель вышел на сверхсветовую мощность!",
    rarity: "Эпическая",
    reward: 700,
    image: comboEngineImage,
    progress: (stats) => capped(stats.bestTimedStreak, 30)
  },
  {
    id: "crystal-shield",
    title: "Кристальный щит",
    description: "Десять раз заверши миссию на время, сохранив все три жизни.",
    congratulations: "Десять идеальных полётов под отсчёт — кристальный щит стал несокрушимым!",
    rarity: "Эпическая",
    reward: 800,
    image: crystalShieldImage,
    progress: (stats) => capped(stats.timedPerfectWins, 10)
  },
  {
    id: "galactic-atlas",
    title: "Галактический атлас",
    description: "Реши 500 примеров на время и пройди таблицы 2–9 в умножении и делении.",
    congratulations: "Пятьсот быстрых решений и все шестнадцать маршрутов нанесены на карту!",
    rarity: "Эпическая",
    reward: 900,
    image: galacticAtlasImage,
    progress: (stats) => compoundProgress(
      stats.timedCorrect / 500,
      (stats.timedMultiplicationTables.length + stats.timedDivisionTables.length) / 16
    )
  },
  {
    id: "double-crown",
    title: "Двойная корона",
    description: "На время выиграй по 7 сложных миссий в обоих режимах и дай по 75 ответов в каждой зоне.",
    congratulations: "Сложные миссии умножения и деления покорены, а все три зоны пройдены — двойная корона твоя!",
    rarity: "Легендарная",
    reward: 1000,
    image: doubleCrownImage,
    progress: (stats) => compoundProgress(
      stats.hardTimedMultiplicationWins / 7,
      stats.hardTimedDivisionWins / 7,
      stats.greenZoneCorrect / 75,
      stats.yellowZoneCorrect / 75,
      stats.grayZoneCorrect / 75
    )
  }
];

export const getAchievementProgress = (
  achievement: AchievementDefinition,
  stats: AchievementStats
) => {
  const progress = achievement.progress(stats);
  return stats.claimedAchievementIds?.includes(achievement.id)
    ? { current: progress.target, target: progress.target }
    : progress;
};

export const isAchievementUnlocked = (
  achievement: AchievementDefinition,
  stats: AchievementStats
) => {
  const progress = getAchievementProgress(achievement, stats);
  return progress.current >= progress.target;
};

export const getUnlockedAchievements = (stats: AchievementStats) => (
  ACHIEVEMENTS.filter((achievement) => isAchievementUnlocked(achievement, stats))
);

export const isAchievementClaimed = (
  achievement: AchievementDefinition,
  stats: AchievementStats
) => stats.claimedAchievementIds?.includes(achievement.id) ?? false;

export const claimAchievementPrize = (
  stats: AchievementStats,
  achievementId: string
): AchievementStats => ({
  ...stats,
  claimedAchievementIds: stats.claimedAchievementIds?.includes(achievementId)
    ? stats.claimedAchievementIds
    : [...(stats.claimedAchievementIds ?? []), achievementId]
});

export const recordCorrectAnswer = (
  stats: AchievementStats,
  options: {
    mode: OperationMode;
    table: number;
    streak: number;
    timedZone: TimedAnswerZone | null;
  }
): AchievementStats => {
  const tableKey = options.mode === "multiplication"
    ? "multiplicationTables"
    : "divisionTables";
  const practicedTables = stats[tableKey].includes(options.table)
    ? stats[tableKey]
    : [...stats[tableKey], options.table].sort((left, right) => left - right);
  const timedTableKey = options.mode === "multiplication"
    ? "timedMultiplicationTables"
    : "timedDivisionTables";
  const timedPracticedTables = !options.timedZone || stats[timedTableKey].includes(options.table)
    ? stats[timedTableKey]
    : [...stats[timedTableKey], options.table].sort((left, right) => left - right);
  const isTimed = options.timedZone !== null;

  return {
    ...stats,
    totalCorrect: stats.totalCorrect + 1,
    multiplicationCorrect: stats.multiplicationCorrect + Number(options.mode === "multiplication"),
    divisionCorrect: stats.divisionCorrect + Number(options.mode === "division"),
    timedCorrect: stats.timedCorrect + Number(isTimed),
    timedMultiplicationCorrect: stats.timedMultiplicationCorrect
      + Number(isTimed && options.mode === "multiplication"),
    timedDivisionCorrect: stats.timedDivisionCorrect
      + Number(isTimed && options.mode === "division"),
    greenZoneCorrect: stats.greenZoneCorrect + Number(options.timedZone === "green"),
    yellowZoneCorrect: stats.yellowZoneCorrect + Number(options.timedZone === "yellow"),
    grayZoneCorrect: stats.grayZoneCorrect + Number(options.timedZone === "gray"),
    bestStreak: Math.max(stats.bestStreak, options.streak),
    bestTimedStreak: isTimed
      ? Math.max(stats.bestTimedStreak, options.streak)
      : stats.bestTimedStreak,
    [tableKey]: practicedTables,
    [timedTableKey]: timedPracticedTables
  };
};

export const recordMissionWin = (
  stats: AchievementStats,
  options: {
    mode: OperationMode;
    difficulty: DifficultyKey;
    perfect: boolean;
    timedMode: boolean;
  }
): AchievementStats => ({
  ...stats,
  multiplicationWins: stats.multiplicationWins + Number(options.mode === "multiplication"),
  divisionWins: stats.divisionWins + Number(options.mode === "division"),
  perfectWins: stats.perfectWins + Number(options.perfect),
  timedPerfectWins: stats.timedPerfectWins + Number(options.timedMode && options.perfect),
  hardMultiplicationWins: stats.hardMultiplicationWins
    + Number(options.mode === "multiplication" && options.difficulty === "hard"),
  hardDivisionWins: stats.hardDivisionWins
    + Number(options.mode === "division" && options.difficulty === "hard"),
  hardTimedMultiplicationWins: stats.hardTimedMultiplicationWins
    + Number(options.timedMode && options.mode === "multiplication" && options.difficulty === "hard"),
  hardTimedDivisionWins: stats.hardTimedDivisionWins
    + Number(options.timedMode && options.mode === "division" && options.difficulty === "hard")
});
