export interface StreakUpdateInput {
  currentStreak: number;
  longestStreak: number;
  streakFreezes: number;
  xpPoints: number;
  lastActiveDate: string | null;
  todayDate: string; // YYYY-MM-DD
  score: number;
  totalQuestions: number;
}

export interface StreakUpdateResult {
  currentStreak: number;
  longestStreak: number;
  streakFreezes: number;
  xpPoints: number;
  lastActiveDate: string;
  xpEarned: number;
  unlockedFreeze: boolean;
}

function diffDaysUtc(fromIso: string, toIso: string): number {
  const from = Date.parse(`${fromIso}T00:00:00Z`);
  const to = Date.parse(`${toIso}T00:00:00Z`);
  return Math.round((to - from) / (1000 * 60 * 60 * 24));
}

/**
 * Updates daily streak, awards Streak Freeze upon reaching 7-day milestones,
 * and computes XP based on completion + accuracy.
 */
export function computeStreakAndXpUpdate(
  input: StreakUpdateInput
): StreakUpdateResult {
  let nextStreak = input.currentStreak;
  let nextFreezes = input.streakFreezes;
  let unlockedFreeze = false;

  if (!input.lastActiveDate) {
    nextStreak = 1;
  } else {
    const gap = diffDaysUtc(input.lastActiveDate, input.todayDate);
    if (gap === 0) {
      nextStreak = Math.max(1, input.currentStreak);
    } else if (gap === 1) {
      nextStreak = input.currentStreak + 1;
    } else if (gap === 2 && nextFreezes > 0) {
      // Automatically consume 1 Streak Freeze to preserve streak across a 1-day miss
      nextFreezes -= 1;
      nextStreak = input.currentStreak + 1;
    } else {
      nextStreak = 1;
    }
  }

  // Unlock a Streak Freeze on completing a 7-day streak (and every 7-day multiple thereafter)
  const hitNewDay = input.lastActiveDate !== input.todayDate;
  if (hitNewDay && nextStreak > 0 && nextStreak % 7 === 0) {
    nextFreezes += 1;
    unlockedFreeze = true;
  }

  const nextLongest = Math.max(input.longestStreak, nextStreak);
  const accuracyBonus = input.score * 10;
  const completionBonus = 20;
  const perfectBonus =
    input.totalQuestions > 0 && input.score === input.totalQuestions ? 30 : 0;
  const xpEarned = completionBonus + accuracyBonus + perfectBonus;

  return {
    currentStreak: nextStreak,
    longestStreak: nextLongest,
    streakFreezes: nextFreezes,
    xpPoints: input.xpPoints + xpEarned,
    lastActiveDate: input.todayDate,
    xpEarned,
    unlockedFreeze,
  };
}
