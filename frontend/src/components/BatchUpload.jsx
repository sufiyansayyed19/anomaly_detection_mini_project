import { useState, useRef } from 'react';
import { predictBatch } from '../api';

export default function BatchUpload() {
  const [file, setFile] = useState(null);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const fileRef = useRef();

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') setDragActive(true);
    else if (e.type === 'dragleave') setDragActive(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files?.[0]) {
      setFile(e.dataTransfer.files[0]);
      setResults(null);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files?.[0]) {
      setFile(e.target.files[0]);
      setResults(null);
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    try {
      const res = await predictBatch(file);
      setResults(res.data);
    } catch (err) {
      setError(err.response?.data?.detail || err.message);
    } finally {
      setLoading(false);
    }
  };

  const downloadResults = () => {
    if (!results) return;
    const header = 'index,is_anomaly,reconstruction_error,threshold,confidence,label\n';
    const rows = results.predictions.map((p, i) =>
      `${i + 1},${p.is_anomaly},${p.reconstruction_error},${p.threshold},${p.confidence},"${p.label}"`
    ).join('\n');

    const blob = new Blob([header + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'anomaly_detection_results.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Upload Area */}
      <div
        className={`glass-card text-center cursor-pointer transition-all ${
          dragActive ? 'border-indigo-400/60 scale-[1.01]' : ''
        }`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={() => fileRef.current?.click()}
      >
        <input ref={fileRef} type="file" accept=".csv,.txt"
          onChange={handleFileChange} className="hidden" />
        <div className="py-10">
          <div className="text-5xl mb-4">📁</div>
          <p className="text-lg text-slate-200 font-medium">
            {file ? file.name : 'Drop a CSV/TXT file here'}
          </p>
          <p className="text-sm text-slate-400 mt-2">
            {file
              ? `${(file.size / 1024).toFixed(1)} KB — Click to change`
              : 'or click to browse • Supports KDD format'
            }
          </p>
        </div>
      </div>

      {file && (
        <button onClick={handleUpload} disabled={loading}
          className="btn-primary w-full py-3 text-base">
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <span className="loader" style={{ width: 18, height: 18 }}></span>
              Processing batch...
            </span>
          ) : '🚀 Run Batch Analysis'}
        </button>
      )}

      {error && (
        <div className="glass-card border-red-500/30">
          <p className="text-red-400">Error: {error}</p>
        </div>
      )}

      {/* Results Summary */}
      {results && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <SummaryCard label="Total Records" value={results.total} color="#6366f1" />
            <SummaryCard label="Normal" value={results.normal} color="#10b981" />
            <SummaryCard label="Anomalies" value={results.anomalies} color="#ef4444" />
            <SummaryCard label="Anomaly Rate" value={`${results.anomaly_rate}%`} color="#f59e0b" />
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <button onClick={downloadResults}
              className="px-4 py-2 rounded-lg text-sm font-medium transition-all"
              style={{ background: 'rgba(6,182,212,0.15)', color: '#06b6d4', border: '1px solid rgba(6,182,212,0.3)' }}>
              📥 Download Results CSV
            </button>
          </div>

          {/* Results Table */}
          <div className="glass-card overflow-x-auto">
            <h3 className="text-lg font-semibold text-slate-200 mb-4">
              Predictions ({results.predictions.length} records)
            </h3>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-700">
                  <th className="text-left p-2 text-slate-400">#</th>
                  <th className="text-left p-2 text-slate-400">Status</th>
                  <th className="text-left p-2 text-slate-400">Recon. Error</th>
                  <th className="text-left p-2 text-slate-400">Threshold</th>
                  <th className="text-left p-2 text-slate-400">Confidence</th>
                </tr>
              </thead>
              <tbody>
                {results.predictions.slice(0, 100).map((pred, i) => (
                  <tr key={i}
                    className={`border-b border-slate-800/50 transition-colors ${
                      pred.is_anomaly ? 'hover:bg-red-500/5' : 'hover:bg-emerald-500/5'
                    }`}>
                    <td className="p-2 text-slate-500">{i + 1}</td>
                    <td className="p-2">
                      <span className={pred.is_anomaly ? 'badge-anomaly' : 'badge-normal'}>
                        {pred.is_anomaly ? 'Anomaly' : 'Normal'}
                      </span>
                    </td>
                    <td className="p-2 font-mono text-xs" style={{
                      color: pred.is_anomaly ? '#f87171' : '#34d399'
                    }}>{pred.reconstruction_error.toFixed(6)}</td>
                    <td className="p-2 font-mono text-xs text-slate-400">
                      {pred.threshold.toFixed(6)}
                    </td>
                    <td className="p-2 font-mono text-xs text-amber-300">
                      {(pred.confidence * 100).toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {results.predictions.length > 100 && (
              <p className="text-center text-slate-500 text-sm py-3">
                Showing first 100 of {results.predictions.length} records
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function SummaryCard({ label, value, color }) {
  return (
    <div className="glass-card text-center">
      <p className="text-2xl font-bold" style={{ color }}>{value}</p>
      <p className="text-xs text-slate-400 mt-1">{label}</p>
    </div>
  );
}
