import React, { useState, useEffect, useCallback } from 'react';
import { ShieldCheck, RefreshCw, Search } from 'lucide-react';
import { adminFetch, formatDateTime } from './api';

export default function AuditLogsViewer() {
  const [logs, setLogs] = useState([]);
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setErr('');
    try {
      const qs = new URLSearchParams({ search, action: actionFilter });
      const data = await adminFetch(`/api/admin/audit-logs?${qs.toString()}`);
      setLogs(data.logs || []);
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }, [search, actionFilter]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const actions = Array.from(new Set(logs.map((l) => l.action))).sort();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="adm-security-banner">
        <ShieldCheck size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
        <strong>Immutable Audit Trail:</strong> All administrator logins, request changes, document downloads, service updates, and exports are permanently logged and cannot be altered or deleted.
      </div>

      <div className="adm-card">
        <div className="adm-toolbar">
          <div className="adm-filters-row">
            <div style={{ position: 'relative', flex: '1 1 240px' }}>
              <Search size={15} style={{ position: 'absolute', left: 10, top: 10, color: '#68726c' }} />
              <input
                className="adm-input"
                style={{ paddingLeft: 32, width: '100%' }}
                placeholder="Search actor, action, target, details..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select className="adm-select" value={actionFilter} onChange={(e) => setActionFilter(e.target.value)}>
              <option value="all">All Actions</option>
              {actions.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
          <button type="button" className="adm-btn adm-btn-outline adm-btn-sm" onClick={loadLogs}>
            <RefreshCw size={14} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {err && <div className="adm-alert adm-alert-err">{err}</div>}

      <div className="adm-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="adm-table-wrap" style={{ border: 'none' }}>
          <table className="adm-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Administrator</th>
                <th>Action</th>
                <th>Target</th>
                <th>Details</th>
                <th>IP Address</th>
              </tr>
            </thead>
            <tbody>
              {loading && logs.length === 0 ? (
                <tr><td colSpan={6}>Loading audit history...</td></tr>
              ) : logs.length === 0 ? (
                <tr><td colSpan={6}>No audit records found.</td></tr>
              ) : (
                logs.map((l) => (
                  <tr key={l.auditId}>
                    <td style={{ whiteSpace: 'nowrap' }}>{formatDateTime(l.createdAt)}</td>
                    <td>
                      <strong>{l.actorName}</strong>
                      <div style={{ fontSize: '0.73rem', color: '#68726c' }}>{l.actorEmail || l.actorId}</div>
                    </td>
                    <td><span className="adm-badge adm-badge-forest">{l.action}</span></td>
                    <td>
                      <div>{l.targetLabel || '—'}</div>
                      <div style={{ fontSize: '0.72rem', color: '#68726c' }}>{l.targetType} {l.targetId}</div>
                    </td>
                    <td style={{ fontSize: '0.8rem' }}>{l.details}</td>
                    <td style={{ fontSize: '0.75rem', color: '#68726c' }}>{l.ipAddress || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
