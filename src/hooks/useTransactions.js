import { useState, useEffect, useMemo, useCallback } from 'react';

export function useTransactions() {
  const [transactions, setTransactions] = useState([]);
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch('/api/transactions');
      const data = await res.json();
      setTransactions(data.transactions);
      setFiles(data.files);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();

    const evtSource = new EventSource('/api/watch');
    evtSource.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'update') fetchData();
    };
    return () => evtSource.close();
  }, [fetchData]);

  const saveOverride = useCallback(async (tx, override) => {
    const key = `${tx.date}|${tx.merchant.toLowerCase().trim()}|${tx.amount}`;
    await fetch('/api/overrides', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key, override }),
    });
    fetchData();
  }, [fetchData]);

  const purchases = useMemo(
    () => transactions.filter((t) => !t.isCredit),
    [transactions]
  );

  const categoryTotals = useMemo(() => {
    const totals = {};
    for (const tx of purchases) {
      totals[tx.category] = (totals[tx.category] || 0) + tx.amount;
    }
    return Object.entries(totals)
      .map(([category, total]) => ({ category, total }))
      .sort((a, b) => b.total - a.total);
  }, [purchases]);

  const monthlyTotals = useMemo(() => {
    const totals = {};
    const adjusted = {};
    for (const tx of purchases) {
      const month = tx.date.slice(0, 7);
      totals[month] = (totals[month] || 0) + tx.amount;
      const share = tx.sharedFlag?.mySharePercent ?? 100;
      adjusted[month] = (adjusted[month] || 0) + (tx.amount * share / 100);
    }
    return Object.keys(totals)
      .sort()
      .map((month) => ({ month, total: totals[month], adjusted: adjusted[month] }));
  }, [purchases]);

  return {
    transactions, purchases, files, loading, error,
    categoryTotals, monthlyTotals, saveOverride,
  };
}
