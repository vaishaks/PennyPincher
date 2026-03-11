import { useMemo } from 'react';

export default function SharedTab({ purchases, saveOverride }) {
  const shared = useMemo(
    () => purchases.filter((t) => t.sharedFlag?.isShared),
    [purchases]
  );

  const totalFlagged = useMemo(
    () => shared.reduce((s, t) => s + t.amount, 0),
    [shared]
  );

  const personalShare = useMemo(
    () => shared.reduce((s, t) => s + (t.amount * (t.sharedFlag?.mySharePercent ?? 50) / 100), 0),
    [shared]
  );

  const reimbursement = totalFlagged - personalShare;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-[#1e293b] rounded-xl p-4">
          <div className="text-xs text-gray-500 uppercase">Total Flagged</div>
          <div className="text-2xl font-bold font-mono text-gray-100 mt-1">
            ${totalFlagged.toFixed(2)}
          </div>
          <div className="text-xs text-gray-500 mt-1">{shared.length} transactions</div>
        </div>
        <div className="bg-[#1e293b] rounded-xl p-4">
          <div className="text-xs text-gray-500 uppercase">Your Share</div>
          <div className="text-2xl font-bold font-mono text-cyan-400 mt-1">
            ${personalShare.toFixed(2)}
          </div>
        </div>
        <div className="bg-[#1e293b] rounded-xl p-4">
          <div className="text-xs text-gray-500 uppercase">Reimbursement Est.</div>
          <div className="text-2xl font-bold font-mono text-emerald-400 mt-1">
            ${reimbursement.toFixed(2)}
          </div>
        </div>
      </div>

      <div className="bg-[#1e293b] rounded-xl overflow-hidden">
        <table className="w-full">
          <thead className="bg-[#0f172a]">
            <tr>
              <th className="px-3 py-2 text-left text-xs font-medium text-gray-400 uppercase">Date</th>
              <th className="px-3 py-2 text-left text-xs font-medium text-gray-400 uppercase">Merchant</th>
              <th className="px-3 py-2 text-right text-xs font-medium text-gray-400 uppercase">Amount</th>
              <th className="px-3 py-2 text-center text-xs font-medium text-gray-400 uppercase">My Share %</th>
              <th className="px-3 py-2 text-right text-xs font-medium text-gray-400 uppercase">My Amount</th>
              <th className="px-3 py-2 text-center text-xs font-medium text-gray-400 uppercase">Confidence</th>
              <th className="px-3 py-2 text-center text-xs font-medium text-gray-400 uppercase">Not Shared</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800">
            {shared.map((tx, i) => {
              const share = tx.sharedFlag?.mySharePercent ?? 50;
              return (
                <tr key={`${tx.date}-${tx.merchant}-${i}`} className="hover:bg-[#0f172a]/50">
                  <td className="px-3 py-2 text-sm font-mono text-gray-300">{tx.date}</td>
                  <td className="px-3 py-2 text-sm text-gray-200 max-w-xs truncate">{tx.merchant}</td>
                  <td className="px-3 py-2 text-sm font-mono text-gray-100 text-right">${tx.amount.toFixed(2)}</td>
                  <td className="px-3 py-2 text-center">
                    <input
                      type="number"
                      value={share}
                      min={0}
                      max={100}
                      onChange={(e) => saveOverride(tx, { mySharePercent: parseInt(e.target.value) || 50 })}
                      className="w-16 bg-[#0f172a] border border-gray-700 rounded px-2 py-1 text-sm font-mono text-center text-gray-200"
                    />
                  </td>
                  <td className="px-3 py-2 text-sm font-mono text-cyan-400 text-right">
                    ${(tx.amount * share / 100).toFixed(2)}
                  </td>
                  <td className="px-3 py-2 text-center">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      tx.sharedFlag?.confidence === 'strong'
                        ? 'bg-cyan-900/50 text-cyan-300'
                        : 'bg-yellow-900/50 text-yellow-300'
                    }`}>
                      {tx.sharedFlag?.confidence}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-center">
                    <button
                      onClick={() => saveOverride(tx, { notShared: true })}
                      className="text-xs text-gray-500 hover:text-red-400 transition-colors"
                    >
                      Dismiss
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
