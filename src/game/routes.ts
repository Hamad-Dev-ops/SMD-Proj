import type { MatchStatus } from '@/engine';

/** Which screen shows a match in this status (used to resume a saved game). */
export function resumeRoute(status: MatchStatus): '/game' | '/round-results' | '/final-results' {
  if (status === 'ROUND_IN_PROGRESS') return '/game';
  if (status === 'MATCH_COMPLETE') return '/final-results';
  return '/round-results';
}
