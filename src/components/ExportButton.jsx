export default function ExportButton() {
  const handleExport = async () => {
    const res = await fetch('/api/export');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pennypincher-export.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <button
      onClick={handleExport}
      className="px-3 py-1.5 text-sm text-gray-400 hover:text-cyan-400 border border-gray-700 hover:border-cyan-600 rounded-lg transition-colors"
    >
      Export Report
    </button>
  );
}
