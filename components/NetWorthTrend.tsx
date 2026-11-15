'use client';

import { useMemo, useState } from 'react';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { AssistantSummary, DashboardState } from '@/types';
import { buildNetWorthTrend } from '@/lib/netWorthTrend';

export default function NetWorthTrend({ summaries, state, netWorth, totalLiabilities }: {
  summaries: AssistantSummary[];
  state: DashboardState;
  netWorth: number;
  totalLiabilities: number;
}) {
  const [months, setMonths] = useState(12);
  const data = useMemo(() => buildNetWorthTrend(summaries, state.scope, state.baseMonth, months,
    { netWorth, totalLiabilities }), [summaries, state.scope, state.baseMonth, months, netWorth, totalLiabilities]);
  const count = data.filter(item => item.netWorth !== null).length;

  return (
    <section className="mb-8 min-w-0 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6" aria-labelledby="net-worth-trend-title">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 id="net-worth-trend-title" className="text-lg font-bold text-gray-900">월별 순자산 · 부채 추이</h2>
        <div className="flex gap-1 rounded-lg bg-gray-100 p-1" aria-label="추이 조회 기간">
          {[6, 12].map(value => <button key={value} type="button" aria-pressed={months === value}
            onClick={() => setMonths(value)}
            className={`min-h-10 rounded-md px-3 text-sm font-medium transition-colors ${months === value ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}>
            {value}개월
          </button>)}
        </div>
      </div>
      <div className="mb-2 text-xs text-gray-500">단위: 억원</div>
      {count > 0 ? <div className="h-[280px] w-full min-w-0" role="img" aria-label={`최근 ${months}개월 순자산과 부채 추이, 기록 ${count}개월`}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 12, right: 16, bottom: 4, left: 0 }} accessibilityLayer>
            <CartesianGrid stroke="#f1f5f9" vertical={false} />
            <XAxis dataKey="month" tickFormatter={value => `${value.slice(2, 4)}.${value.slice(5)}`} tick={{ fontSize: 12, fill: '#6b7280' }} tickLine={false} axisLine={false} minTickGap={24} />
            <YAxis width={64} tickFormatter={value => new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 1 }).format(value / 100000000)} tick={{ fontSize: 12, fill: '#6b7280' }} tickLine={false} axisLine={false} />
            <Tooltip formatter={(value: number, name: string) => [`${new Intl.NumberFormat('ko-KR').format(Math.round(value))}원`, name]}
              labelFormatter={value => `${String(value).slice(0, 4)}년 ${Number(String(value).slice(5))}월`}
              contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
            <Legend iconType="circle" wrapperStyle={{ fontSize: 12, paddingTop: 12 }} />
            <Line type="linear" dataKey="netWorth" name="순자산" stroke="#10B981" strokeWidth={2.5} dot={{ r: 4 }} activeDot={{ r: 6 }} connectNulls={false} isAnimationActive={false} />
            <Line type="linear" dataKey="totalLiabilities" name="부채" stroke="#F43F5E" strokeWidth={2.5} strokeDasharray="6 4" dot={{ r: 4 }} activeDot={{ r: 6 }} connectNulls={false} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div> : <div className="flex h-[280px] items-center justify-center text-sm text-gray-500">선택한 기간에 저장된 월별 기록이 없습니다.</div>}
      <p className="mt-3 text-xs text-gray-500">현재 월은 최신 잔액, 지난 월은 해당 월에 저장된 재무 요약 기준입니다. 기록이 없는 월은 비워둡니다.{count === 1 ? ' 기록이 2개월 이상 쌓이면 추이 선이 표시됩니다.' : ''}</p>
    </section>
  );
}
