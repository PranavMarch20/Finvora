import React, { useState, useEffect } from 'react';
import {
  RefreshCw,
  ArrowRight,
  Clock,
  Activity,
  FileCheck2,
  BarChart3
} from 'lucide-react';
import { adminFetch, formatDateTime, getPriorityBadgeClass, getStatusBadgeClass } from './api';

export default function AdminDashboard({ onNavigate, permissions = [] }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [trendMode, setTrendMode] = useState('monthly');

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminFetch('/api/admin/dashboard');
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading && !data) {
    return <div className="adm-card">Loading real-time operations overview...</div>;
  }

  if (error) {
    return (
      <div className="adm-alert adm-alert-err">
        <span>{error}</span>
        <button type="button" className="adm-btn adm-btn-outline adm-btn-sm" onClick={loadDashboard}>
          Retry
        </button>
      </div>
    );
  }

  const m = data?.metrics || {};
  const cs = data?.completionStats || {};
  const trends = trendMode === 'monthly' ? data?.monthlyTrends || [] : data?.yearlyTrends || [];
  const maxTrend = Math.max(1, ...trends.map((t) => t.count));
  const maxService = Math.max(1, ...(data?.serviceDistribution || []).map((s) => s.count));

  const kpis = [
    { label: 'Total Service Requests', value: m.totalRequests ?? 0, foot: "All recorded submissions", accent: true },
    { label: 'New & Unread', value: m.newAndUnread ?? 0, foot: 'Requires initial triage' },
    { label: 'Pending Requests', value: m.pendingRequests ?? 0, foot: 'Active non-closed items' },
    { label: 'Under Review', value: m.underReview ?? 0, foot: 'Being evaluated' },
    { label: 'In Progress', value: m.inProgress ?? 0, foot: 'Execution active' },
    { label: 'Completed Requests', value: m.completed ?? 0, foot: `${cs.completionRate ?? 0}% completion rate` },
    { label: 'Rejected & Cancelled', value: m.rejectedAndCancelled ?? 0, foot: 'Closed without delivery' },
    { label: 'Total Customers', value: m.totalCustomers ?? 0, foot: 'Unique CRM profiles' },
    { label: "Today's Enquiries", value: m.todaysEnquiries ?? 0, foot: 'Received today' },
    { label: 'Overdue / Deadlines', value: m.overdueCount ?? 0, foot: `${m.pendingDocs ?? 0} docs pending review` }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="adm-toolbar">
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {permissions.includes('requests:read') && (
            <button type="button" className="adm-btn adm-btn-primary" onClick={() => onNavigate('requests')}>
              <span>Manage Service Requests</span>
              <ArrowRight size={14} />
            </button>
          )}
          {permissions.includes('tasks:read') && (
            <button type="button" className="adm-btn adm-btn-outline" onClick={() => onNavigate('tasks')}>
              <Clock size={14} />
              <span>Follow-ups & Calendar</span>
            </button>
          )}
          {permissions.includes('reports:read') && (
            <button type="button" className="adm-btn adm-btn-outline" onClick={() => onNavigate('reports')}>
              <BarChart3 size={14} />
              <span>Analytics & Exports</span>
            </button>
          )}
        </div>
        <button type="button" className="adm-btn adm-btn-outline adm-btn-sm" onClick={loadDashboard} disabled={loading}>
          <RefreshCw size={14} />
          <span>{loading ? 'Refreshing...' : 'Refresh Overview'}</span>
        </button>
      </div>

      <div className="adm-kpi-grid">
        {kpis.map((k) => (
          <div key={k.label} className={`adm-kpi-card ${k.accent ? 'accent' : ''}`}>
            <div className="adm-kpi-label">{k.label}</div>
            <div className="adm-kpi-value">{k.value}</div>
            <div className="adm-kpi-foot" style={k.accent ? { color: '#d6e3dc' } : undefined}>
              {k.foot}
            </div>
          </div>
        ))}
      </div>

      <div className="adm-grid-2">
        <div className="adm-card">
          <div className="adm-card-head">
            <h3 className="adm-card-title">Service-Wise Enquiry Distribution</h3>
            <span className="adm-badge adm-badge-forest">Top Services</span>
          </div>
          {(data?.serviceDistribution || []).length === 0 ? (
            <p style={{ fontSize: '0.84rem', color: '#68726c' }}>No service requests recorded yet.</p>
          ) : (
            (data?.serviceDistribution || []).slice(0, 8).map((item) => (
              <div key={item.service} className="adm-bar-row">
                <div className="adm-bar-meta">
                  <span>{item.service}</span>
                  <strong>{item.count}</strong>
                </div>
                <div className="adm-bar-track">
                  <div
                    className="adm-bar-fill"
                    style={{ width: `${Math.max(4, (item.count / maxService) * 100)}%` }}
                  />
                </div>
              </div>
            ))
          )}
        </div>

        <div className="adm-card">
          <div className="adm-card-head">
            <h3 className="adm-card-title">Enquiry Volume Trends</h3>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className={`adm-btn adm-btn-sm ${trendMode === 'monthly' ? 'adm-btn-primary' : 'adm-btn-outline'}`}
                onClick={() => setTrendMode('monthly')}
              >
                Monthly
              </button>
              <button
                type="button"
                className={`adm-btn adm-btn-sm ${trendMode === 'yearly' ? 'adm-btn-primary' : 'adm-btn-outline'}`}
                onClick={() => setTrendMode('yearly')}
              >
                Yearly
              </button>
            </div>
          </div>
          {trends.length === 0 ? (
            <p style={{ fontSize: '0.84rem', color: '#68726c' }}>No trend data available yet.</p>
          ) : (
            <div className="adm-trend-chart">
              {trends.map((t) => {
                const label = t.month || t.year;
                const pct = Math.max(6, (t.count / maxTrend) * 100);
                return (
                  <div key={label} className="adm-trend-col">
                    <span className="adm-trend-val">{t.count}</span>
                    <div className="adm-trend-bar" style={{ height: `${pct}%` }} title={`${label}: ${t.count}`} />
                    <span className="adm-trend-lbl">{label}</span>
                  </div>
                );
              })}
            </div>
          )}

          <div
            style={{
              marginTop: 18,
              paddingTop: 14,
              borderTop: '1px solid #e5e8e6',
              display: 'flex',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 12
            }}
          >
            <div>
              <div style={{ fontSize: '0.74rem', color: '#68726c', fontWeight: 600 }}>COMPLETION RATE</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#123d2b' }}>
                <FileCheck2 size={16} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                {cs.completionRate ?? 0}% ({cs.completedCount ?? 0}/{cs.totalCount ?? 0})
              </div>
            </div>
            <div>
              <div style={{ fontSize: '0.74rem', color: '#68726c', fontWeight: 600 }}>AVG TURNAROUND</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#10271d' }}>
                {cs.avgTurnaroundDays ?? 0} days
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="adm-grid-2">
        <div className="adm-card">
          <div className="adm-card-head">
            <h3 className="adm-card-title">Upcoming Deadlines & Follow-ups (Next 7 Days)</h3>
            <button type="button" className="adm-btn adm-btn-outline adm-btn-sm" onClick={() => onNavigate('tasks')}>
              Open Calendar
            </button>
          </div>
          {(data?.upcomingDeadlines || []).length === 0 ? (
            <p style={{ fontSize: '0.84rem', color: '#68726c' }}>No upcoming deadlines or scheduled follow-ups.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {data.upcomingDeadlines.map((item, idx) => (
                <div
                  key={`${item.id}-${idx}`}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                    padding: '10px 12px',
                    border: '1px solid #e5e8e6',
                    borderRadius: 8,
                    background: item.overdue ? '#fef2f2' : '#ffffff'
                  }}
                >
                  <div>
                    <div style={{ fontSize: '0.84rem', fontWeight: 600 }}>{item.title}</div>
                    <div style={{ fontSize: '0.74rem', color: '#68726c' }}>
                      {item.kind} • {item.id} • Due {formatDateTime(item.dueAt)}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    {item.overdue && <span className="adm-badge adm-badge-red">Overdue</span>}
                    <span className={getPriorityBadgeClass(item.priority)}>{item.priority}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="adm-card">
          <div className="adm-card-head">
            <h3 className="adm-card-title">Recent Administrative Activity</h3>
            {permissions.includes('audit:read') && (
              <button type="button" className="adm-btn adm-btn-outline adm-btn-sm" onClick={() => onNavigate('audit')}>
                Full Audit Log
              </button>
            )}
          </div>
          {(data?.recentActivities || []).length === 0 ? (
            <p style={{ fontSize: '0.84rem', color: '#68726c' }}>No administrative activities recorded yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {data.recentActivities.slice(0, 8).map((log) => (
                <div
                  key={log.auditId}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: 10,
                    paddingBottom: 8,
                    borderBottom: '1px solid #f1f3f2'
                  }}
                >
                  <div>
                    <div style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                      <Activity size={13} style={{ verticalAlign: 'middle', marginRight: 6, color: '#123d2b' }} />
                      {log.actorName} — <span style={{ color: '#123d2b' }}>{log.action}</span>
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#68726c' }}>
                      {log.targetLabel ? `${log.targetLabel}: ` : ''}
                      {log.details}
                    </div>
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#858f89', whiteSpace: 'nowrap' }}>
                    {formatDateTime(log.createdAt)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="adm-card">
        <div className="adm-card-head">
          <h3 className="adm-card-title">Latest Incoming Requests</h3>
          <button type="button" className="adm-btn adm-btn-outline adm-btn-sm" onClick={() => onNavigate('requests')}>
            View All Requests
          </button>
        </div>
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Reference ID</th>
                <th>Client</th>
                <th>Service Required</th>
                <th>Status</th>
                <th>Assigned To</th>
                <th>Submitted</th>
              </tr>
            </thead>
            <tbody>
              {(data?.recentRequests || []).map((r) => (
                <tr key={r.referenceId}>
                  <td><strong>{r.referenceId}</strong></td>
                  <td>
                    <div>{r.fullName}</div>
                    <div style={{ fontSize: '0.74rem', color: '#68726c' }}>{r.email}</div>
                  </td>
                  <td>{r.serviceRequired}</td>
                  <td><span className={getStatusBadgeClass(r.status)}>{r.status}</span></td>
                  <td>{r.assignedToName || 'Unassigned'}</td>
                  <td>{formatDateTime(r.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
