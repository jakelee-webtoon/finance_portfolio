import type { AssistantSummary, Scope } from '../types';
import { previousMonth, seoulDate } from './calendar';

export function buildNetWorthTrend(
  summaries: AssistantSummary[], scope: Scope, endMonth: string, months: number,
  current: { netWorth: number; totalLiabilities: number }, now = new Date()
) {
  const byMonth = new Map<string, AssistantSummary>();
  for (const summary of summaries) {
    // Older reports can be generated for arbitrary months using today's balances.
    // Only observations recorded during their own month are historical balances.
    if (summary.scope !== scope || !summary.generatedAt) continue;
    const recorded = new Date(summary.generatedAt);
    if (!Number.isFinite(recorded.getTime()) || seoulDate(recorded).slice(0, 7) !== summary.month) continue;
    const { netWorth, totalLiabilities } = summary.snapshot;
    if (!Number.isFinite(netWorth) || !Number.isFinite(totalLiabilities)) continue;
    const prior = byMonth.get(summary.month);
    if (!prior || summary.generatedAt > prior.generatedAt) byMonth.set(summary.month, summary);
  }
  const monthKeys = [endMonth];
  while (monthKeys.length < months) monthKeys.unshift(previousMonth(monthKeys[0]));
  return monthKeys.map(month => {
    const saved = byMonth.get(month)?.snapshot;
    const value = month === seoulDate(now).slice(0, 7) ? current : saved;
    return { month, netWorth: value?.netWorth ?? null, totalLiabilities: value?.totalLiabilities ?? null };
  });
}
