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

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: "first-signal",
    title: "Первый маршрут",
    description: "Дай 10 правильных ответов в любых миссиях.",
    congratulations: "Первый маршрут пройден — десять верных сигналов приняты!",
    rarity: "Обычная",
    reward: 100,
    image: firstSignalImage,
    progress: (stats) => capped(stats.totalCorrect, 10)
  },
  {
    id: "star-multiplier",
    title: "Звёздный множитель",
    description: "Реши 25 примеров на умножение.",
    congratulations: "Двадцать пять умножений зажгли целое созвездие!",
    rarity: "Обычная",
    reward: 200,
    image: starMultiplierImage,
    progress: (stats) => capped(stats.multiplicationCorrect, 25)
  },
  {
    id: "division-master",
    title: "Мастер деления",
    description: "Реши 25 примеров на деление.",
    congratulations: "Ты без остатка разделил двадцать пять космических кристаллов!",
    rarity: "Обычная",
    reward: 300,
    image: divisionMasterImage,
    progress: (stats) => capped(stats.divisionCorrect, 25)
  },
  {
    id: "green-flash",
    title: "Зелёная вспышка",
    description: "В режиме на время дай 15 ответов в зелёной зоне.",
    congratulations: "Пятнадцать молниеносных ответов — ты быстрее звёздного света!",
    rarity: "Редкая",
    reward: 400,
    image: greenFlashImage,
    progress: (stats) => capped(stats.greenZoneCorrect, 15)
  },
  {
    id: "combo-engine",
    title: "Комбо-двигатель",
    description: "Собери серию из 20 правильных ответов без ошибки.",
    congratulations: "Двадцать ответов подряд — комбо-двигатель вышел на полную мощность!",
    rarity: "Редкая",
    reward: 500,
    image: comboEngineImage,
    progress: (stats) => capped(stats.bestStreak, 20)
  },
  {
    id: "multiplication-orbit",
    title: "Орбита умножения",
    description: "Победи в трёх миссиях умножения.",
    congratulations: "Три миссии умножения завершены — орбита покорена!",
    rarity: "Редкая",
    reward: 600,
    image: multiplicationOrbitImage,
    progress: (stats) => capped(stats.multiplicationWins, 3)
  },
  {
    id: "division-orbit",
    title: "Орбита деления",
    description: "Победи в трёх миссиях деления.",
    congratulations: "Три миссии деления завершены — ты командир этой орбиты!",
    rarity: "Эпическая",
    reward: 700,
    image: divisionOrbitImage,
    progress: (stats) => capped(stats.divisionWins, 3)
  },
  {
    id: "crystal-shield",
    title: "Кристальный щит",
    description: "Трижды заверши миссию, сохранив все три жизни.",
    congratulations: "Три идеальных полёта — кристальный щит стал несокрушимым!",
    rarity: "Эпическая",
    reward: 800,
    image: crystalShieldImage,
    progress: (stats) => capped(stats.perfectWins, 3)
  },
  {
    id: "galactic-atlas",
    title: "Галактический атлас",
    description: "Реши 200 примеров и открой все таблицы 2–9 в обоих режимах.",
    congratulations: "Двести примеров и все шестнадцать маршрутов нанесены на карту!",
    rarity: "Эпическая",
    reward: 900,
    image: galacticAtlasImage,
    progress: (stats) => capped(Math.floor(Math.min(
      stats.totalCorrect / 200,
      (stats.multiplicationTables.length + stats.divisionTables.length) / 16
    ) * 100), 100)
  },
  {
    id: "double-crown",
    title: "Двойная корона",
    description: "Дважды победи сложный режим в умножении и дважды — в делении.",
    congratulations: "По две сложные победы в обеих галактиках — двойная корона твоя!",
    rarity: "Легендарная",
    reward: 1000,
    image: doubleCrownImage,
    progress: (stats) => capped(
      Math.min(stats.hardMultiplicationWins, 2) + Math.min(stats.hardDivisionWins, 2),
      4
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
    greenZone: boolean;
  }
): AchievementStats => {
  const tableKey = options.mode === "multiplication"
    ? "multiplicationTables"
    : "divisionTables";
  const practicedTables = stats[tableKey].includes(options.table)
    ? stats[tableKey]
    : [...stats[tableKey], options.table].sort((left, right) => left - right);

  return {
    ...stats,
    totalCorrect: stats.totalCorrect + 1,
    multiplicationCorrect: stats.multiplicationCorrect + Number(options.mode === "multiplication"),
    divisionCorrect: stats.divisionCorrect + Number(options.mode === "division"),
    greenZoneCorrect: stats.greenZoneCorrect + Number(options.greenZone),
    bestStreak: Math.max(stats.bestStreak, options.streak),
    [tableKey]: practicedTables
  };
};

export const recordMissionWin = (
  stats: AchievementStats,
  options: {
    mode: OperationMode;
    difficulty: DifficultyKey;
    perfect: boolean;
  }
): AchievementStats => ({
  ...stats,
  multiplicationWins: stats.multiplicationWins + Number(options.mode === "multiplication"),
  divisionWins: stats.divisionWins + Number(options.mode === "division"),
  perfectWins: stats.perfectWins + Number(options.perfect),
  hardMultiplicationWins: stats.hardMultiplicationWins
    + Number(options.mode === "multiplication" && options.difficulty === "hard"),
  hardDivisionWins: stats.hardDivisionWins
    + Number(options.mode === "division" && options.difficulty === "hard")
});
