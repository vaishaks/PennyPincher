import { useMemo, useState } from 'react';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  LineChart, Line,
} from 'recharts';

const COLORS = [
  '#06b6d4', '#8b5cf6', '#f59e0b', '#10b981', '#ef4444',
  '#ec4899', '#6366f1', '#14b8a6', '#f97316', '#84cc16', '#64748b',
];

export default function OverviewTab({ purchases, categoryTotals, monthlyTotals }) {
  const [showAdjusted, setShowAdjusted] = useState(false);

  const totalSpent = useMemo(
    () => purchases.reduce((sum, t) => sum + t.amount, 0),
    [purchases]
  );

  const adjustedTotal = useMemo(
    () => purchases.reduce((sum, t) => {
      const share = t.sharedFlag?.mySharePercent ?? 100;
      return sum + (t.amount * share / 100);
    }, 0),
    [purchases]
  );

  const dates = useMemo(() => {
    const d = purchases.map((t) => t.date).sort();
    if (!d.length) return { days: 1, largest: null };
    const first = new Date(d[0]);
    const last = new Date(d[d.length - 1]);
    const days = Math.max(1, Math.ceil((last - first) / 86400000));
    const largest = purchases.reduce((max, t) => t.amount > max.amount ? t : max, purchases[0]);
    return { days, largest };
  }, [purchases]);

  const dailySpend = useMemo(() => {
    const map = {};
    for (const tx of purchases) {
      map[tx.date] = (map[tx.date] || 0) + tx.amount;
    }
    return Object.entries(map)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, amount]) => ({ date: date.slice(5), amount: Math.round(amount) }));
  }, [purchases]);

  const donutData = useMemo(() => {
    const adjusted = {};
    for (const tx of purchases) {
      const share = tx.sharedFlag?.mySharePercent ?? 100;
      adjusted[tx.category] = (adjusted[tx.category] || 0) + (tx.amount * share / 100);
    }
    return Object.entries(adjusted)
      .map(([name, value]) => ({ name, value: Math.round(value) }))
      .sort((a, b) => b.value - a.value);
  }, [purchases]);

  const barData = useMemo(() => {
    return monthlyTotals.map((m) => ({
      month: m.month.slice(2),
      total: Math.round(m.total),
      adjusted: Math.round(m.adjusted),
    }));
  }, [monthlyTotals]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-5 gap-4">
        <SummaryCard label="Total Spent" value={`$${totalSpent.toFixed(2)}`} />
        <SummaryCard label="Adjusted Total" value={`$${adjustedTotal.toFixed(2)}`} accent />
        <SummaryCard label="Avg / Day" value={`$${(totalSpent / dates.days).toFixed(2)}`} />
        <SummaryCard label="Largest" value={dates.largest ? `$${dates.largest.amount.toFixed(2)}` : '-'} sub={dates.largest?.merchant.slice(0, 25)} />
        <SummaryCard label="Transactions" value={purchases.length} />
      </div>

      <div className="grid grid-cols-2 gap-6">
        <div className="bg-[#1e293b] rounded-xl p-4">
          <h3 className="text-sm font-semibold text-gray-400 mb-3">Spending by Category</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie data={donutData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={110} paddingAngle={2}>
                {donutData.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-[#1e293b] rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-gray-400">Monthly Spending</h3>
            <label className="flex items-center gap-2 text-xs text-gray-500">
              <input type="checkbox" checked={showAdjusted} onChange={(e) => setShowAdjusted(e.target.checked)} className="rounded" />
              Adjusted for shared
            </label>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={barData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="month" tick={{ fill: '#94a3b8', fontSize: 12 }} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} />
              <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }} />
              <Bar dataKey={showAdjusted ? 'adjusted' : 'total'} fill="#06b6d4" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-[#1e293b] rounded-xl p-4">
        <h3 className="text-sm font-semibold text-gray-400 mb-3">Daily Spending</h3>
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={dailySpend}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
            <XAxis dataKey="date" tick={{ fill: '#94a3b8', fontSize: 10 }} interval="preserveStartEnd" />
            <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} />
            <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }} />
            <Line type="monotone" dataKey="amount" stroke="#06b6d4" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function SummaryCard({ label, value, sub, accent }) {
  return (
    <div className="bg-[#1e293b] rounded-xl p-4">
      <div className="text-xs text-gray-500 uppercase tracking-wider">{label}</div>
      <div className={`text-2xl font-bold font-mono mt-1 ${accent ? 'text-cyan-400' : 'text-gray-100'}`}>
        {value}
      </div>
      {sub && <div className="text-xs text-gray-500 mt-1 truncate">{sub}</div>}
    </div>
  );
}
