export default function BudgetTab({ budget, budgetLoading, budgetError, generateBudget }) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-200">AI Budget Recommendations</h2>
        <button
          onClick={generateBudget}
          disabled={budgetLoading}
          className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 disabled:bg-gray-700 disabled:text-gray-500 text-white text-sm font-medium rounded-lg transition-colors"
        >
          {budgetLoading ? 'Generating...' : 'Generate Budget'}
        </button>
      </div>

      {budgetError && (
        <div className="bg-red-900/30 border border-red-800 rounded-lg p-4 text-red-300 text-sm">
          {budgetError}
        </div>
      )}

      {budgetLoading && (
        <div className="bg-[#1e293b] rounded-xl p-6 animate-pulse space-y-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-6 bg-gray-700 rounded" />
          ))}
        </div>
      )}

      {budget && (
        <>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-[#1e293b] rounded-xl p-5">
              <div className="text-xs text-gray-500 uppercase">Financial Health Score</div>
              <div className={`text-4xl font-bold font-mono mt-2 ${
                budget.healthScore >= 7 ? 'text-emerald-400'
                  : budget.healthScore >= 4 ? 'text-yellow-400'
                    : 'text-red-400'
              }`}>
                {budget.healthScore}/10
              </div>
            </div>
            <div className="bg-[#1e293b] rounded-xl p-5">
              <div className="text-xs text-gray-500 uppercase">Monthly Savings Target</div>
              <div className="text-4xl font-bold font-mono text-cyan-400 mt-2">
                ${budget.savingsTarget?.toFixed(2) || '0.00'}
              </div>
            </div>
          </div>

          {budget.summary && (
            <div className="bg-[#1e293b] rounded-xl p-5">
              <p className="text-sm text-gray-300">{budget.summary}</p>
            </div>
          )}

          {budget.categories && (
            <div className="bg-[#1e293b] rounded-xl overflow-hidden">
              <table className="w-full">
                <thead className="bg-[#0f172a]">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase">Category</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-400 uppercase">Actual/mo</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-400 uppercase">Recommended</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-400 uppercase">Variance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                  {budget.categories.map((cat) => {
                    const variance = (cat.actual || 0) - (cat.recommended || 0);
                    return (
                      <tr key={cat.category} className="hover:bg-[#0f172a]/50">
                        <td className="px-4 py-3 text-sm text-gray-200">{cat.category}</td>
                        <td className="px-4 py-3 text-sm font-mono text-gray-100 text-right">
                          ${(cat.actual || 0).toFixed(2)}
                        </td>
                        <td className="px-4 py-3 text-sm font-mono text-gray-100 text-right">
                          ${(cat.recommended || 0).toFixed(2)}
                        </td>
                        <td className={`px-4 py-3 text-sm font-mono text-right ${
                          variance > 0 ? 'text-red-400' : 'text-emerald-400'
                        }`}>
                          {variance > 0 ? '+' : ''}${variance.toFixed(2)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {!budget && !budgetLoading && (
        <div className="text-center py-12 text-gray-500">
          Click "Generate Budget" to get AI-powered budget recommendations.
        </div>
      )}
    </div>
  );
}
