import { useState } from 'react';
import { predictSingle } from '../api';

const DEFAULT_VALUES = {
  duration: 0, protocol_type: 'tcp', service: 'http', flag: 'SF',
  src_bytes: 215, dst_bytes: 45076, land: 0, wrong_fragment: 0, urgent: 0,
  hot: 0, num_failed_logins: 0, logged_in: 1, num_compromised: 0,
  root_shell: 0, su_attempted: 0, num_root: 0, num_file_creations: 0,
  num_shells: 0, num_access_files: 0, num_outbound_cmds: 0,
  is_host_login: 0, is_guest_login: 0, count: 7, srv_count: 7,
  serror_rate: 0, srv_serror_rate: 0, rerror_rate: 0, srv_rerror_rate: 0,
  same_srv_rate: 1, diff_srv_rate: 0, srv_diff_host_rate: 0,
  dst_host_count: 255, dst_host_srv_count: 255, dst_host_same_srv_rate: 1,
  dst_host_diff_srv_rate: 0, dst_host_same_src_port_rate: 0,
  dst_host_srv_diff_host_rate: 0, dst_host_serror_rate: 0,
  dst_host_srv_serror_rate: 0, dst_host_rerror_rate: 0,
  dst_host_srv_rerror_rate: 0,
};

const CATEGORICAL = {
  protocol_type: ['tcp', 'udp', 'icmp'],
  service: ['http', 'smtp', 'ftp_data', 'ftp', 'telnet', 'private', 'domain_u', 'other', 'finger', 'pop_3', 'auth', 'ssh'],
  flag: ['SF', 'S0', 'REJ', 'RSTR', 'RSTO', 'SH', 'S1', 'S2', 'RSTOS0', 'S3', 'OTH'],
};

// Group features for cleaner UI
const FEATURE_GROUPS = [
  {
    label: 'Connection Basics',
    fields: ['duration', 'protocol_type', 'service', 'flag', 'src_bytes', 'dst_bytes', 'land', 'wrong_fragment', 'urgent'],
  },
  {
    label: 'Content Features',
    fields: ['hot', 'num_failed_logins', 'logged_in', 'num_compromised', 'root_shell', 'su_attempted', 'num_root', 'num_file_creations', 'num_shells', 'num_access_files', 'num_outbound_cmds', 'is_host_login', 'is_guest_login'],
  },
  {
    label: 'Time-based Traffic',
    fields: ['count', 'srv_count', 'serror_rate', 'srv_serror_rate', 'rerror_rate', 'srv_rerror_rate', 'same_srv_rate', 'diff_srv_rate', 'srv_diff_host_rate'],
  },
  {
    label: 'Host-based Traffic',
    fields: ['dst_host_count', 'dst_host_srv_count', 'dst_host_same_srv_rate', 'dst_host_diff_srv_rate', 'dst_host_same_src_port_rate', 'dst_host_srv_diff_host_rate', 'dst_host_serror_rate', 'dst_host_srv_serror_rate', 'dst_host_rerror_rate', 'dst_host_srv_rerror_rate'],
  },
];

export default function PredictForm() {
  const [formData, setFormData] = useState({ ...DEFAULT_VALUES });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [expandedGroup, setExpandedGroup] = useState(0);

  const handleChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: CATEGORICAL[field] ? value : parseFloat(value) || 0,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await predictSingle(formData);
      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.detail || err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadPreset = (type) => {
    if (type === 'normal') {
      setFormData({ ...DEFAULT_VALUES });
    } else {
      setFormData({
        ...DEFAULT_VALUES,
        protocol_type: 'tcp', service: 'private', flag: 'S0',
        src_bytes: 0, dst_bytes: 0, logged_in: 0,
        count: 200, srv_count: 15, serror_rate: 1, srv_serror_rate: 1,
        same_srv_rate: 0.08, diff_srv_rate: 0.06,
        dst_host_count: 255, dst_host_srv_count: 15,
        dst_host_same_srv_rate: 0.06, dst_host_serror_rate: 1,
        dst_host_srv_serror_rate: 1,
      });
    }
    setResult(null);
  };

  return (
    <div className="space-y-6">
      {/* Presets */}
      <div className="glass-card">
        <h3 className="text-lg font-semibold text-slate-200 mb-3">Quick Presets</h3>
        <div className="flex gap-3 flex-wrap">
          <button onClick={() => loadPreset('normal')}
            className="px-4 py-2 rounded-lg text-sm font-medium transition-all"
            style={{ background: 'rgba(16,185,129,0.15)', color: '#10b981', border: '1px solid rgba(16,185,129,0.3)' }}>
            ✅ Normal HTTP Traffic
          </button>
          <button onClick={() => loadPreset('attack')}
            className="px-4 py-2 rounded-lg text-sm font-medium transition-all"
            style={{ background: 'rgba(239,68,68,0.15)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.3)' }}>
            🚨 Neptune Attack
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {FEATURE_GROUPS.map((group, gi) => (
          <div key={gi} className="glass-card">
            <button type="button"
              onClick={() => setExpandedGroup(expandedGroup === gi ? -1 : gi)}
              className="w-full flex items-center justify-between text-left">
              <h3 className="text-md font-semibold text-slate-200">{group.label}</h3>
              <span className="text-slate-400 text-xl">
                {expandedGroup === gi ? '−' : '+'}
              </span>
            </button>

            {expandedGroup === gi && (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 mt-4">
                {group.fields.map(field => (
                  <div key={field}>
                    <label className="block text-xs text-slate-400 mb-1">
                      {field.replace(/_/g, ' ')}
                    </label>
                    {CATEGORICAL[field] ? (
                      <select
                        value={formData[field]}
                        onChange={(e) => handleChange(field, e.target.value)}
                        className="input-field"
                      >
                        {CATEGORICAL[field].map(opt => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="number"
                        step="any"
                        value={formData[field]}
                        onChange={(e) => handleChange(field, e.target.value)}
                        className="input-field"
                      />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}

        <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-base">
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <span className="loader" style={{ width: 18, height: 18 }}></span>
              Analyzing...
            </span>
          ) : '🔍 Analyze Network Connection'}
        </button>
      </form>

      {/* Result */}
      {error && (
        <div className="glass-card border-red-500/30">
          <p className="text-red-400">Error: {error}</p>
        </div>
      )}

      {result && (
        <div className={`glass-card ${result.is_anomaly ? 'border-red-500/40' : 'border-emerald-500/40'}`}
          style={{ borderWidth: '2px' }}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-bold">
              {result.is_anomaly ? '🚨 ANOMALY DETECTED' : '✅ NORMAL TRAFFIC'}
            </h3>
            <span className={result.is_anomaly ? 'badge-anomaly' : 'badge-normal'}>
              {result.label}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <MetricBox
              label="Reconstruction Error"
              value={result.reconstruction_error.toFixed(6)}
              color={result.is_anomaly ? '#ef4444' : '#10b981'}
            />
            <MetricBox
              label="Threshold"
              value={result.threshold.toFixed(6)}
              color="#6366f1"
            />
            <MetricBox
              label="Confidence Score"
              value={`${(result.confidence * 100).toFixed(1)}%`}
              color="#f59e0b"
            />
          </div>

          {/* Visual bar */}
          <div className="mt-4">
            <div className="flex justify-between text-xs text-slate-400 mb-1">
              <span>Normal</span>
              <span>Threshold ({result.threshold.toFixed(4)})</span>
              <span>Anomaly</span>
            </div>
            <div className="h-3 rounded-full overflow-hidden" style={{ background: 'rgba(15,23,42,0.8)' }}>
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.min((result.reconstruction_error / (result.threshold * 2)) * 100, 100)}%`,
                  background: result.is_anomaly
                    ? 'linear-gradient(90deg, #f59e0b, #ef4444)'
                    : 'linear-gradient(90deg, #10b981, #06b6d4)',
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function MetricBox({ label, value, color }) {
  return (
    <div className="text-center p-3 rounded-lg" style={{ background: `${color}15` }}>
      <p className="text-2xl font-bold font-mono" style={{ color }}>{value}</p>
      <p className="text-xs text-slate-400 mt-1">{label}</p>
    </div>
  );
}
