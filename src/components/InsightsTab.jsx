export default function InsightsTab({ insights, insightsLoading, insightsError, generateInsights }) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-200">AI Spending Insights</h2>
        <button
          onClick={generateInsights}
          disabled={insightsLoading}
          className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 disabled:bg-gray-700 disabled:text-gray-500 text-white text-sm font-medium rounded-lg transition-colors"
        >
          {insightsLoading ? 'Analyzing...' : 'Generate Insights'}
        </button>
      </div>

      {insightsError && (
        <div className="bg-red-900/30 border border-red-800 rounded-lg p-4 text-red-300 text-sm">
          {insightsError}
        </div>
      )}

      {insightsLoading && (
        <div className="grid grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-[#1e293b] rounded-xl p-5 animate-pulse">
              <div className="h-4 bg-gray-700 rounded w-3/4 mb-3" />
              <div className="h-3 bg-gray-700 rounded w-full mb-2" />
              <div className="h-3 bg-gray-700 rounded w-5/6" />
            </div>
          ))}
        </div>
      )}

      {insights && (
        <div className="grid grid-cols-2 gap-4">
          {insights.map((item, i) => (
            <div key={i} className="bg-[#1e293b] rounded-xl p-5">
              <div className="flex items-start gap-3">
                <span className="text-2xl">{item.icon}</span>
                <div>
                  <h3 className="font-semibold text-gray-200">{item.title}</h3>
                  <p className="text-sm text-gray-400 mt-1">{item.insight}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {!insights && !insightsLoading && (
        <div className="text-center py-12 text-gray-500">
          Click "Generate Insights" to get AI-powered spending analysis.
        </div>
      )}
    </div>
  );
}
