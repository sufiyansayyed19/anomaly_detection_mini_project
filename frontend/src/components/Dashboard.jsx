import { useState, useEffect } from 'react';
import { getStats, getModelInfo } from '../api';
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, LineChart, Line, Legend
} from 'recharts';

const COLORS = {
  normal: '#10b981',
  attack: '#ef4444',
  chart: ['#6366f1', '#06b6d4', '#f59e0b', '#ec4899', '#8b5cf6',
          '#14b8a6', '#f97316', '#ef4444', '#84cc16', '#3b82f6',
          '#a855f7', '#e879f9', '#22d3ee', '#fb923c', '#4ade80']
};

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [modelInfo, setModelInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchData() {
      try {
        const statsRes = await getStats();
        setStats(statsRes.data);
      } catch (err) {
        setError(err.message || 'Failed to connect to API');
      }
      try {
        const modelRes = await getModelInfo();
        setModelInfo(modelRes.data);
      } catch (err) {
        console.warn('Model info not available:', err.message);
      }
      setLoading(false);
    }
    fetchData();
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <div className="loader"></div>
      <span className="ml-3 text-slate-400">Loading dashboard...</span>
    </div>
  );

  if (error) return (
    <div className="glass-card text-center py-10">
      <p className="text-red-400 text-lg mb-2">⚠ Connection Error</p>
      <p className="text-slate-400 text-sm">Make sure the FastAPI backend is running on port 8000</p>
      <p className="text-slate-500 text-xs mt-2">{error}</p>
    </div>
  );

  // Prepare chart data
  const pieData = [
    { name: 'Normal', value: stats?.train_normal || 0 },
    { name: 'Attack', value: stats?.train_attack || 0 },
  ];

  const attackData = stats?.attack_types
    ? Object.entries(stats.attack_types).map(([name, count]) => ({ name, count }))
    : [];

  const historyData = stats?.training_history?.loss
    ? stats.training_history.loss.map((loss, i) => ({
        epoch: i + 1,
        loss: loss,
        val_loss: stats.training_history.val_loss[i],
      }))
    : [];

  return (
    <div className="space-y-6">
      {/* ─── Stat Cards ─── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Training Samples"
          value={stats?.train_total?.toLocaleString()}
          icon="📊"
          color="indigo"
        />
        <StatCard
          title="Normal Traffic"
          value={stats?.train_normal?.toLocaleString()}
          icon="✅"
          color="emerald"
        />
        <StatCard
          title="Attack Traffic"
          value={stats?.train_attack?.toLocaleString()}
          icon="🚨"
          color="red"
        />
        <StatCard
          title="Features"
          value={stats?.num_features}
          icon="🔢"
          color="cyan"
        />
      </div>

      {/* ─── Charts Row 1 ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pie Chart */}
        <div className="glass-card">
          <h3 className="text-lg font-semibold mb-4 text-slate-200">
            Traffic Distribution (Training Set)
          </h3>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={70}
                outerRadius={110}
                paddingAngle={4}
                dataKey="value"
                label={({ name, percent }) =>
                  `${name} ${(percent * 100).toFixed(1)}%`
                }
              >
                <Cell fill={COLORS.normal} />
                <Cell fill={COLORS.attack} />
              </Pie>
              <Tooltip
                contentStyle={{
                  background: '#1e293b', border: '1px solid #334155',
                  borderRadius: '8px', color: '#f1f5f9'
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Bar Chart */}
        <div className="glass-card">
          <h3 className="text-lg font-semibold mb-4 text-slate-200">
            Top Attack Types
          </h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={attackData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis type="number" tick={{ fill: '#94a3b8', fontSize: 12 }} />
              <YAxis dataKey="name" type="category" width={90}
                tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <Tooltip
                contentStyle={{
                  background: '#1e293b', border: '1px solid #334155',
                  borderRadius: '8px', color: '#f1f5f9'
                }}
              />
              <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                {attackData.map((_, i) => (
                  <Cell key={i} fill={COLORS.chart[i % COLORS.chart.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* ─── Training Loss Chart ─── */}
      {historyData.length > 0 && (
        <div className="glass-card">
          <h3 className="text-lg font-semibold mb-4 text-slate-200">
            Training History (Loss)
          </h3>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={historyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="epoch" tick={{ fill: '#94a3b8' }}
                label={{ value: 'Epoch', position: 'insideBottom', offset: -5, fill: '#94a3b8' }} />
              <YAxis tick={{ fill: '#94a3b8' }}
                label={{ value: 'MSE Loss', angle: -90, position: 'insideLeft', fill: '#94a3b8' }} />
              <Tooltip
                contentStyle={{
                  background: '#1e293b', border: '1px solid #334155',
                  borderRadius: '8px', color: '#f1f5f9'
                }}
              />
              <Legend />
              <Line type="monotone" dataKey="loss" stroke="#6366f1"
                strokeWidth={2} dot={false} name="Training Loss" />
              <Line type="monotone" dataKey="val_loss" stroke="#06b6d4"
                strokeWidth={2} dot={false} name="Validation Loss" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* ─── Model Info ─── */}
      {modelInfo && (
        <div className="glass-card">
          <h3 className="text-lg font-semibold mb-4 text-slate-200">
            Model Architecture
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div className="text-center p-3 rounded-lg" style={{ background: 'rgba(99,102,241,0.1)' }}>
              <p className="text-2xl font-bold text-indigo-400">
                {modelInfo.total_params?.toLocaleString()}
              </p>
              <p className="text-sm text-slate-400">Total Parameters</p>
            </div>
            <div className="text-center p-3 rounded-lg" style={{ background: 'rgba(6,182,212,0.1)' }}>
              <p className="text-2xl font-bold text-cyan-400">
                {modelInfo.layers?.length}
              </p>
              <p className="text-sm text-slate-400">Layers</p>
            </div>
            <div className="text-center p-3 rounded-lg" style={{ background: 'rgba(245,158,11,0.1)' }}>
              <p className="text-2xl font-bold text-amber-400">
                {modelInfo.threshold?.toFixed(6)}
              </p>
              <p className="text-sm text-slate-400">Anomaly Threshold</p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-700">
                  <th className="text-left p-2 text-slate-400">Layer</th>
                  <th className="text-left p-2 text-slate-400">Type</th>
                  <th className="text-left p-2 text-slate-400">Output Shape</th>
                  <th className="text-right p-2 text-slate-400">Params</th>
                </tr>
              </thead>
              <tbody>
                {modelInfo.layers?.map((layer, i) => (
                  <tr key={i} className="border-b border-slate-800 hover:bg-slate-800/50">
                    <td className="p-2 text-indigo-300">{layer.name}</td>
                    <td className="p-2 text-slate-300">{layer.type}</td>
                    <td className="p-2 text-slate-400 font-mono text-xs">{layer.output_shape}</td>
                    <td className="p-2 text-right text-cyan-300">{layer.params.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ title, value, icon, color }) {
  const colorMap = {
    indigo: 'rgba(99,102,241,0.15)',
    emerald: 'rgba(16,185,129,0.15)',
    red: 'rgba(239,68,68,0.15)',
    cyan: 'rgba(6,182,212,0.15)',
  };
  const textMap = {
    indigo: '#818cf8',
    emerald: '#34d399',
    red: '#f87171',
    cyan: '#22d3ee',
  };

  return (
    <div className="glass-card flex items-center gap-4">
      <div className="text-3xl p-3 rounded-xl" style={{ background: colorMap[color] }}>
        {icon}
      </div>
      <div>
        <p className="text-sm text-slate-400">{title}</p>
        <p className="text-2xl font-bold" style={{ color: textMap[color] }}>
          {value || '—'}
        </p>
      </div>
    </div>
  );
}
