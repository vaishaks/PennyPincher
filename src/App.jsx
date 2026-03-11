import { useState } from 'react';
import { useTransactions } from './hooks/useTransactions';
import { useInsights } from './hooks/useInsights';
import FileListPanel from './components/FileListPanel';
import OverviewTab from './components/OverviewTab';
import TransactionsTab from './components/TransactionsTab';
import SharedTab from './components/SharedTab';
import InsightsTab from './components/InsightsTab';
import BudgetTab from './components/BudgetTab';
import ExportButton from './components/ExportButton';

const TABS = ['Overview', 'Transactions', 'Shared', 'Insights', 'Budget'];

export default function App() {
  const [activeTab, setActiveTab] = useState('Overview');
  const txData = useTransactions();
  const aiData = useInsights();

  if (txData.loading) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center">
        <div className="text-cyan-400 text-xl animate-pulse">Loading statements...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f172a] text-gray-100 flex">
      {/* Sidebar */}
      <aside className="w-72 bg-[#0f172a] border-r border-gray-800 p-4 overflow-y-auto flex-shrink-0">
        <h1 className="text-2xl font-bold text-cyan-400 mb-6">PennyPincher</h1>
        <FileListPanel files={txData.files} />
      </aside>

      {/* Main */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* Tab bar */}
        <nav className="flex items-center gap-1 px-6 pt-4 border-b border-gray-800">
          {TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
                activeTab === tab
                  ? 'bg-[#1e293b] text-cyan-400 border-b-2 border-cyan-400'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              {tab}
            </button>
          ))}
          <div className="ml-auto">
            <ExportButton />
          </div>
        </nav>

        {/* Tab content */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'Overview' && <OverviewTab {...txData} />}
          {activeTab === 'Transactions' && <TransactionsTab {...txData} />}
          {activeTab === 'Shared' && <SharedTab {...txData} />}
          {activeTab === 'Insights' && <InsightsTab {...aiData} />}
          {activeTab === 'Budget' && <BudgetTab {...aiData} />}
        </div>
      </main>
    </div>
  );
}
