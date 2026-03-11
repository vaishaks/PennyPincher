import { useState, useCallback } from 'react';

export function useInsights() {
  const [insights, setInsights] = useState(null);
  const [budget, setBudget] = useState(null);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [budgetLoading, setBudgetLoading] = useState(false);
  const [insightsError, setInsightsError] = useState(null);
  const [budgetError, setBudgetError] = useState(null);

  const generateInsights = useCallback(async () => {
    setInsightsLoading(true);
    setInsightsError(null);
    try {
      const res = await fetch('/api/insights', { method: 'POST' });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setInsights(data.insights);
    } catch (err) {
      setInsightsError(err.message);
    } finally {
      setInsightsLoading(false);
    }
  }, []);

  const generateBudget = useCallback(async () => {
    setBudgetLoading(true);
    setBudgetError(null);
    try {
      const res = await fetch('/api/budget', { method: 'POST' });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setBudget(data.budget);
    } catch (err) {
      setBudgetError(err.message);
    } finally {
      setBudgetLoading(false);
    }
  }, []);

  return {
    insights, budget,
    insightsLoading, budgetLoading,
    insightsError, budgetError,
    generateInsights, generateBudget,
  };
}
