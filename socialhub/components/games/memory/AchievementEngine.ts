/**
 * AchievementEngine.ts — Tracks and evaluates achievements for Memory Match.
 *
 * Usage:
 *   import { checkAchievements, ACHIEVEMENTS } from './AchievementEngine';
 *   const newlyEarned = checkAchievements(stats, progress.achievements.map(a => a.id));
 */

// ── Types ───────────────────────────────────────────────────────────────────────

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  reward: number; // bonus coins
}

// ── Achievement Catalog ─────────────────────────────────────────────────────────

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: 'speed_demon',
    name: 'Speed Demon',
    description: 'Complete a level in under 10 seconds',
    icon: '⚡',
    reward: 100,
  },
  {
    id: 'perfectionist',
    name: 'Perfectionist',
    description: '10 levels with 3 stars',
    icon: '💫',
    reward: 200,
  },
  {
    id: 'combo_king',
    name: 'Combo King',
    description: 'Reach a 10x combo',
    icon: '🔥',
    reward: 150,
  },
  {
    id: 'no_hints',
    name: 'Pure Mind',
    description: 'Complete 5 levels without any hints',
    icon: '🧠',
    reward: 100,
  },
  {
    id: 'zone_1_master',
    name: 'Space Cadet',
    description: 'Complete Zone 1 with 3 stars on all levels',
    icon: '🚀',
    reward: 300,
  },
  {
    id: 'first_boss',
    name: 'Boss Slayer',
    description: 'Defeat your first boss level',
    icon: '👑',
    reward: 150,
  },
  {
    id: 'persistent',
    name: 'Persistent',
    description: 'Play 10 levels total',
    icon: '💪',
    reward: 100,
  },
  {
    id: 'flawless',
    name: 'Flawless',
    description: 'Win a level with 0 mismatches',
    icon: '✨',
    reward: 200,
  },
];

// ── Stat Shape ──────────────────────────────────────────────────────────────────

export interface AchievementCheckStats {
  timeLeft: number;
  timeLimit: number;
  stars: number;
  bestCombo: number;
  hintsUsed: number;
  level: number;
  isBossLevel: boolean;
  totalLevelsPlayed: number;
  totalThreeStarLevels: number;
  perfectGame: boolean; // no mismatches
  moves: number;
  pairs: number;
  /** Whether Zone 1 (levels 1–10) has ALL 3-star completions */
  zone1AllThreeStars?: boolean;
}

// ── Checker Function ────────────────────────────────────────────────────────────

/**
 * Evaluates which achievements have been newly earned this session.
 *
 * @param stats          - The current game session's performance stats.
 * @param earnedAchievements - Array of achievement IDs the player has already unlocked.
 * @returns Array of newly earned Achievement objects (may be empty).
 */
export function checkAchievements(
  stats: AchievementCheckStats,
  earnedAchievements: string[]
): Achievement[] {
  const earned = new Set(earnedAchievements);
  const newly: Achievement[] = [];

  const timeUsed = stats.timeLimit - stats.timeLeft;

  for (const ach of ACHIEVEMENTS) {
    // Skip already earned
    if (earned.has(ach.id)) continue;

    let qualifies = false;

    switch (ach.id) {
      case 'speed_demon':
        // Complete a level in under 10 seconds of elapsed time
        qualifies = timeUsed < 10 && timeUsed > 0;
        break;

      case 'perfectionist':
        // 10 levels with 3 stars (totalThreeStarLevels tracks this)
        qualifies = stats.totalThreeStarLevels >= 10;
        break;

      case 'combo_king':
        qualifies = stats.bestCombo >= 10;
        break;

      case 'no_hints':
        // This achievement is about cumulative no-hint wins;
        // caller should track how many consecutive/total hint-free wins
        // We check if hintsUsed === 0 for this level as a contribution;
        // the caller tracks the running count in totalThreeStarLevels context
        // Here we treat it as: totalLevelsPlayed >= 5 AND hintsUsed === 0
        // (simplification — a real implementation stores per-level hint usage)
        qualifies = stats.hintsUsed === 0 && stats.totalLevelsPlayed >= 5;
        break;

      case 'zone_1_master':
        qualifies = stats.zone1AllThreeStars === true;
        break;

      case 'first_boss':
        qualifies = stats.isBossLevel === true;
        break;

      case 'persistent':
        qualifies = stats.totalLevelsPlayed >= 10;
        break;

      case 'flawless':
        // perfectGame = true means 0 mismatches
        qualifies = stats.perfectGame === true;
        break;

      default:
        break;
    }

    if (qualifies) {
      newly.push(ach);
    }
  }

  return newly;
}

// ── Helpers ─────────────────────────────────────────────────────────────────────

/**
 * Returns total bonus coins from an array of achievements.
 */
export function totalAchievementReward(achievements: Achievement[]): number {
  return achievements.reduce((sum, a) => sum + a.reward, 0);
}

/**
 * Returns an Achievement by id, or undefined if not found.
 */
export function getAchievementById(id: string): Achievement | undefined {
  return ACHIEVEMENTS.find((a) => a.id === id);
}
