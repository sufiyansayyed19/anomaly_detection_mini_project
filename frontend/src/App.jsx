import { useState } from 'react';
import './index.css';
import Dashboard from './components/Dashboard';
import PredictForm from './components/PredictForm';
import BatchUpload from './components/BatchUpload';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: '📊' },
  { id: 'predict', label: 'Predict', icon: '🔍' },
  { id: 'batch', label: 'Batch Upload', icon: '📁' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');

  return (
    <div className="min-h-screen flex" style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1a1a2e 50%, #0f172a 100%)' }}>

      {/* ─── Sidebar ─── */}
      <aside className="flex flex-col border-r border-slate-800/60 shrink-0 sticky top-0 h-screen"
        style={{ width: '260px', background: 'rgba(15,23,42,0.95)', backdropFilter: 'blur(16px)' }}>

        {/* Brand */}
        <div className="flex items-center gap-3 border-b border-slate-800/40" style={{ padding: '20px 24px' }}>
          <div className="flex items-center justify-center text-lg pulse-glow"
            style={{ width: '42px', height: '42px', borderRadius: '12px', background: 'linear-gradient(135deg, #6366f1, #06b6d4)' }}>
            🛡
          </div>
          <div>
            <h1 className="font-bold gradient-text" style={{ fontSize: '18px', lineHeight: '1.2' }}>Shield AI</h1>
            <p style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>Anomaly Detection System</p>
          </div>
        </div>

        {/* Nav Links */}
        <nav className="flex-1" style={{ padding: '20px 16px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {NAV_ITEMS.map(item => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '12px 16px',
                  borderRadius: '12px',
                  fontSize: '14px',
                  fontWeight: 500,
                  border: activeTab === item.id ? '1px solid rgba(99,102,241,0.3)' : '1px solid transparent',
                  background: activeTab === item.id
                    ? 'linear-gradient(135deg, rgba(99,102,241,0.25), rgba(6,182,212,0.15))'
                    : 'transparent',
                  color: activeTab === item.id ? '#ffffff' : '#94a3b8',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  textAlign: 'left',
                }}
              >
                <span style={{ fontSize: '18px' }}>{item.icon}</span>
                <span>{item.label}</span>
                {activeTab === item.id && (
                  <span style={{
                    marginLeft: 'auto', width: '7px', height: '7px',
                    borderRadius: '50%', background: '#818cf8'
                  }}></span>
                )}
              </button>
            ))}
          </div>
        </nav>

        {/* Sidebar Footer */}
        <div style={{ padding: '16px 20px', borderTop: '1px solid rgba(30,41,59,0.6)' }}>
          <div style={{
            background: 'rgba(30,41,59,0.5)', borderRadius: '10px', padding: '12px',
            textAlign: 'center', fontSize: '10px', color: '#64748b', lineHeight: '1.5'
          }}>
            NSL-KDD Dataset · ML Mini Project
          </div>
        </div>
      </aside>

      {/* ─── Main Content ─── */}
      <div className="flex-1 flex flex-col min-h-screen overflow-auto">
        {/* Page Header */}
        <header style={{
          padding: '24px 32px', borderBottom: '1px solid rgba(30,41,59,0.5)',
          background: 'rgba(15,23,42,0.5)', backdropFilter: 'blur(8px)'
        }}>
          <h2 style={{ fontSize: '22px', fontWeight: 700, color: '#f1f5f9' }}>
            {NAV_ITEMS.find(n => n.id === activeTab)?.icon}{' '}
            {NAV_ITEMS.find(n => n.id === activeTab)?.label}
          </h2>
          <p style={{ fontSize: '13px', color: '#64748b', marginTop: '4px' }}>
            {activeTab === 'dashboard' && 'Dataset overview, model metrics & training history'}
            {activeTab === 'predict' && 'Analyze a single network connection for anomalies'}
            {activeTab === 'batch' && 'Upload CSV/TXT files for bulk anomaly detection'}
          </p>
        </header>

        {/* Page Body */}
        <main className="flex-1 overflow-auto" style={{ padding: '28px 32px' }}>
          {activeTab === 'dashboard' && <Dashboard />}
          {activeTab === 'predict' && <PredictForm />}
          {activeTab === 'batch' && <BatchUpload />}
        </main>
      </div>
    </div>
  );
}
