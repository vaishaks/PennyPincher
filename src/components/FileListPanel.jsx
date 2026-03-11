export default function FileListPanel({ files }) {
  if (!files.length) {
    return (
      <div className="p-4 text-gray-500 text-sm">
        No statements loaded. Place PDF files in the raw_data/ folder.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider px-2">
        Statements ({files.length})
      </h3>
      {files.map((file) => (
        <div
          key={file.filename}
          className="px-3 py-2 rounded-lg bg-[#1e293b] text-sm"
        >
          <div className="font-medium text-gray-200 truncate" title={file.filename}>
            {file.cardLast4 && (
              <span className="text-cyan-400 font-mono mr-2">
                •{file.cardLast4}
              </span>
            )}
            {file.filename}
          </div>
          <div className="text-xs text-gray-500 mt-1 flex justify-between">
            <span>
              {file.dateRange
                ? `${file.dateRange.from} → ${file.dateRange.to}`
                : 'Unknown dates'}
            </span>
            <span className="font-mono">{file.transactionCount} txns</span>
          </div>
        </div>
      ))}
    </div>
  );
}
