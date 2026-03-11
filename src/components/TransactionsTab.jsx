import { useState, useMemo } from 'react';

const CATEGORIES = [
  'All', 'Groceries', 'Eating Out', 'Transportation', 'Shopping',
  'Entertainment', 'Health & Wellness', 'Home & Utilities', 'Travel',
  'Business & Professional', 'Education', 'Other',
];

export default function TransactionsTab({ purchases, saveOverride }) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [monthFilter, setMonthFilter] = useState('All');
  const [sharedFilter, setSharedFilter] = useState('All');
  const [sortField, setSortField] = useState('date');
  const [sortDir, setSortDir] = useState('desc');

  const months = useMemo(() => {
    const m = [...new Set(purchases.map((t) => t.date.slice(0, 7)))].sort().reverse();
    return ['All', ...m];
  }, [purchases]);

  const filtered = useMemo(() => {
    let result = purchases;

    if (search) {
      const q = search.toLowerCase();
      result = result.filter((t) => t.merchant.toLowerCase().includes(q));
    }
    if (categoryFilter !== 'All') {
      result = result.filter((t) => t.category === categoryFilter);
    }
    if (monthFilter !== 'All') {
      result = result.filter((t) => t.date.startsWith(monthFilter));
    }
    if (sharedFilter === 'Shared') {
      result = result.filter((t) => t.sharedFlag?.isShared);
    } else if (sharedFilter === 'Personal') {
      result = result.filter((t) => !t.sharedFlag?.isShared);
    }

    result = [...result].sort((a, b) => {
      let cmp = 0;
      if (sortField === 'date') cmp = a.date.localeCompare(b.date);
      else if (sortField === 'amount') cmp = a.amount - b.amount;
      else if (sortField === 'merchant') cmp = a.merchant.localeCompare(b.merchant);
      else if (sortField === 'category') cmp = a.category.localeCompare(b.category);
      return sortDir === 'desc' ? -cmp : cmp;
    });

    return result;
  }, [purchases, search, categoryFilter, monthFilter, sharedFilter, sortField, sortDir]);

  const toggleSort = (field) => {
    if (sortField === field) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortField(field); setSortDir('desc'); }
  };

  const SortHeader = ({ field, children }) => (
    <th
      className="px-3 py-2 text-left text-xs font-medium text-gray-400 uppercase tracking-wider cursor-pointer hover:text-gray-200"
      onClick={() => toggleSort(field)}
    >
      {children} {sortField === field ? (sortDir === 'asc' ? '\u2191' : '\u2193') : ''}
    </th>
  );

  return (
    <div className="space-y-4">
      <div className="flex gap-3 items-center flex-wrap">
        <input
          type="text"
          placeholder="Search merchants..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="bg-[#1e293b] border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 placeholder-gray-500 w-64 focus:outline-none focus:border-cyan-500"
        />
        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="bg-[#1e293b] border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200">
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)} className="bg-[#1e293b] border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200">
          {months.map((m) => <option key={m}>{m}</option>)}
        </select>
        <select value={sharedFilter} onChange={(e) => setSharedFilter(e.target.value)} className="bg-[#1e293b] border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200">
          <option>All</option>
          <option>Shared</option>
          <option>Personal</option>
        </select>
        <span className="text-sm text-gray-500 ml-auto">
          {filtered.length} transactions
        </span>
      </div>

      <div className="bg-[#1e293b] rounded-xl overflow-hidden">
        <table className="w-full">
          <thead className="bg-[#0f172a]">
            <tr>
              <SortHeader field="date">Date</SortHeader>
              <SortHeader field="merchant">Merchant</SortHeader>
              <SortHeader field="category">Category</SortHeader>
              <SortHeader field="amount">Amount</SortHeader>
              <th className="px-3 py-2 text-left text-xs font-medium text-gray-400 uppercase">Shared</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800">
            {filtered.map((tx, i) => (
              <tr key={`${tx.date}-${tx.merchant}-${tx.amount}-${i}`} className="hover:bg-[#0f172a]/50">
                <td className="px-3 py-2 text-sm font-mono text-gray-300">{tx.date}</td>
                <td className="px-3 py-2 text-sm text-gray-200 max-w-xs truncate" title={tx.merchant}>
                  {tx.merchant}
                </td>
                <td className="px-3 py-2">
                  <select
                    value={tx.category}
                    onChange={(e) => saveOverride(tx, { category: e.target.value })}
                    className="bg-transparent border border-gray-700 rounded px-2 py-1 text-xs text-gray-300"
                  >
                    {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </td>
                <td className="px-3 py-2 text-sm font-mono text-gray-100 text-right">
                  ${tx.amount.toFixed(2)}
                </td>
                <td className="px-3 py-2">
                  {tx.sharedFlag?.isShared && (
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      tx.sharedFlag.confidence === 'strong'
                        ? 'bg-cyan-900/50 text-cyan-300'
                        : 'bg-yellow-900/50 text-yellow-300'
                    }`}>
                      {tx.sharedFlag.confidence === 'strong' ? 'Shared' : 'Maybe'}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
