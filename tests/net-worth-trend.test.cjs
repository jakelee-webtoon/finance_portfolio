const test = require('node:test');
const assert = require('node:assert/strict');
require('sucrase/register/ts');
const { buildNetWorthTrend } = require('../lib/netWorthTrend.ts');
const current = { netWorth: 800, totalLiabilities: 600 };
const now = new Date('2026-11-15T00:00:00Z');
const summary = (month, generatedAt, scope = 'combined', netWorth = 700) => ({
  month, generatedAt, scope, snapshot: { netWorth, totalLiabilities: 650 },
});

test('uses saved balances for the matching scope and latest observation; leaves missing months empty', () => {
  const data = buildNetWorthTrend([
    summary('2026-10', '2026-10-01T00:00:00Z'),
    summary('2026-10', '2026-10-31T00:00:00Z', 'combined', 750),
    summary('2026-10', '2026-10-31T01:00:00Z', 'wife', 100),
  ], 'combined', '2026-11', 6, current, now);
  assert.equal(data.length, 6);
  assert.deepEqual(data[0], { month: '2026-06', netWorth: null, totalLiabilities: null });
  assert.equal(data[4].netWorth, 750);
  assert.equal(data[5].netWorth, 800);
});

test('does not misrepresent reports generated later or live balances as historical data', () => {
  const data = buildNetWorthTrend([summary('2026-10', '2026-11-15T00:00:00Z')], 'combined', '2026-10', 12, current, now);
  assert.equal(data[0].month, '2025-11');
  assert.ok(data.every(item => item.netWorth === null));
});

test('uses Seoul month boundary and preserves zero and negative balances', () => {
  const data = buildNetWorthTrend([
    summary('2026-10', '2026-09-30T15:00:00Z', 'combined', -100),
  ], 'combined', '2026-11', 6, { netWorth: 0, totalLiabilities: 0 }, now);
  assert.equal(data[4].netWorth, -100);
  assert.equal(data[5].netWorth, 0);
});
