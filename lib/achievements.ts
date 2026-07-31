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
    title: "Первый сигнал",
    description: "Дай первый правильный ответ в любой миссии.",
    congratulations: "Ты отправил свой первый правильный сигнал в космос!",
    rarity: "Обычная",
    reward: 100,
    image: firstSignalImage,
    progress: (stats) => capped(stats.totalCorrect, 1)
  },
  {
    id: "star-multiplier",
    title: "Звёздный множитель",
    description: "Реши первый пример на умножение.",
    congratulations: "Твоё умножение зажгло новую звезду!",
    rarity: "Обычная",
    reward: 200,
    image: starMultiplierImage,
    progress: (stats) => capped(stats.multiplicationCorrect, 1)
  },
  {
    id: "division-master",
    title: "Мастер деления",
    description: "Реши первый пример на деление.",
    congratulations: "Ты разделил космический кристалл идеально поровну!",
    rarity: "Обычная",
    reward: 300,
    image: divisionMasterImage,
    progress: (stats) => capped(stats.divisionCorrect, 1)
  },
  {
    id: "green-flash",
    title: "Зелёная вспышка",
    description: "Пять раз ответь в зелёной зоне таймера.",
    congratulations: "Ты быстрее светового сигнала — пять зелёных ответов!",
    rarity: "Редкая",
    reward: 400,
    image: greenFlashImage,
    progress: (stats) => capped(stats.greenZoneCorrect, 5)
  },
  {
    id: "combo-engine",
    title: "Комбо-двигатель",
    description: "Собери серию из пяти правильных ответов.",
    congratulations: "Комбо-двигатель набрал полную мощность!",
    rarity: "Редкая",
    reward: 500,
    image: comboEngineImage,
    progress: (stats) => capped(stats.bestStreak, 5)
  },
  {
    id: "multiplication-orbit",
    title: "Орбита умножения",
    description: "Победи в одной миссии умножения.",
    congratulations: "Орбита умножения покорена — корона твоя!",
    rarity: "Редкая",
    reward: 600,
    image: multiplicationOrbitImage,
    progress: (stats) => capped(stats.multiplicationWins, 1)
  },
  {
    id: "division-orbit",
    title: "Орбита деления",
    description: "Победи в одной миссии деления.",
    congratulations: "Ты стал командиром орбиты деления!",
    rarity: "Эпическая",
    reward: 700,
    image: divisionOrbitImage,
    progress: (stats) => capped(stats.divisionWins, 1)
  },
  {
    id: "crystal-shield",
    title: "Кристальный щит",
    description: "Заверши миссию, сохранив все три жизни.",
    congratulations: "Ракета прошла маршрут без единой царапины!",
    rarity: "Эпическая",
    reward: 800,
    image: crystalShieldImage,
    progress: (stats) => capped(stats.perfectWins, 1)
  },
  {
    id: "galactic-atlas",
    title: "Галактический атлас",
    description: "Дай верный ответ по каждой таблице 2–9 в обоих режимах.",
    congratulations: "Все шестнадцать маршрутов нанесены на галактическую карту!",
    rarity: "Эпическая",
    reward: 900,
    image: galacticAtlasImage,
    progress: (stats) => capped(
      stats.multiplicationTables.length + stats.divisionTables.length,
      16
    )
  },
  {
    id: "double-crown",
    title: "Двойная корона",
    description: "Победи сложный режим в умножении и делении.",
    congratulations: "Ты покорил обе математические галактики!",
    rarity: "Легендарная",
    reward: 1000,
    image: doubleCrownImage,
    progress: (stats) => capped(
      Number(stats.hardMultiplicationWins > 0) + Number(stats.hardDivisionWins > 0),
      2
    )
  }
];

export const isAchievementUnlocked = (
  achievement: AchievementDefinition,
  stats: AchievementStats
) => {
  const progress = achievement.progress(stats);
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
