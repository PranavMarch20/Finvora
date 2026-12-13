import React, { useState, useEffect, useCallback } from 'react';
import { Download, RefreshCw } from 'lucide-react';
import { adminFetch, formatDate } from './api';

export default function ReportsAnalytics({ permissions = [], admins = [] }) {
  const [report, setReport] = useState(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [service, setService] = useState('all');
  const [adminId, setAdminId] = useState('all');
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  const canExport = permissions.includes('reports:export');

  const buildQuery = useCallback(() => {
    const qs = new URLSearchParams();
    if (startDate) qs.set('startDate', startDate);
    if (endDate) qs.set('endDate', endDate);
    if (service !== 'all') qs.set('service', service);
    if (adminId !== 'all') qs.set('adminId', adminId);
    return qs.toString();
  }, [startDate, endDate, service, adminId]);

  const loadReports = useCallback(async () => {
    setLoading(true);
    setErr('');
    try {
      const data = await adminFetch(`/api/admin/reports?${buildQuery()}`);
      setReport(data);
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }, [buildQuery]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const s = report?.summary || {};
  const serviceOptions = (report?.serviceReport || []).map((item) => item.service);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="adm-card">
        <div className="adm-toolbar">
          <div className="adm-filters-row">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              <label style={{ fontSize: '0.7rem', color: '#68726c', fontWeight: 600 }}>From Date</label>
              <input type="date" className="adm-input" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              <label style={{ fontSize: '0.7rem', color: '#68726c', fontWeight: 600 }}>To Date</label>
              <input type="date" className="adm-input" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              <label style={{ fontSize: '0.7rem', color: '#68726c', fontWeight: 600 }}>Service</label>
              <select className="adm-select" value={service} onChange={(e) => setService(e.target.value)}>
                <option value="all">All Services</option>
                {serviceOptions.map((sv) => <option key={sv} value={sv}>{sv}</option>)}
              </select>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              <label style={{ fontSize: '0.7rem', color: '#68726c', fontWeight: 600 }}>Administrator</label>
              <select className="adm-select" value={adminId} onChange={(e) => setAdminId(e.target.value)}>
                <option value="all">All Administrators</option>
                {admins.map((a) => <option key={a.adminId} value={a.adminId}>{a.name}</option>)}
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="adm-btn adm-btn-outline adm-btn-sm" onClick={loadReports}>
              <RefreshCw size={14} />
              <span>Apply</span>
            </button>
            {canExport && (
              <>
                <a href={`/api/admin/reports/export?format=csv&${buildQuery()}`} className="adm-btn adm-btn-primary adm-btn-sm">
                  <Download size={14} />
                  <span>Export CSV</span>
                </a>
                <a href={`/api/admin/reports/export?format=json&${buildQuery()}`} className="adm-btn adm-btn-outline adm-btn-sm">
                  <Download size={14} />
                  <span>Export JSON</span>
                </a>
              </>
            )}
          </div>
        </div>
      </div>

      {err && <div className="adm-alert adm-alert-err">{err}</div>}
      {loading && !report ? (
        <div className="adm-card">Generating reports...</div>
      ) : (
        <>
          <div className="adm-kpi-grid">
            <div className="adm-kpi-card accent">
              <div className="adm-kpi-label">Filtered Requests</div>
              <div className="adm-kpi-value">{s.totalRequests ?? 0}</div>
            </div>
            <div className="adm-kpi-card">
              <div className="adm-kpi-label">Conversion Rate</div>
              <div className="adm-kpi-value">{s.conversionRate ?? 0}%</div>
              <div className="adm-kpi-foot">Approved / In Progress / Completed</div>
            </div>
            <div className="adm-kpi-card">
              <div className="adm-kpi-label">Completion Rate</div>
              <div className="adm-kpi-value">{s.completionRate ?? 0}%</div>
              <div className="adm-kpi-foot">{s.completedRequests ?? 0} completed</div>
            </div>
            <div className="adm-kpi-card">
              <div className="adm-kpi-label">Pending Requests</div>
              <div className="adm-kpi-value">{s.pendingRequests ?? 0}</div>
            </div>
            <div className="adm-kpi-card">
              <div className="adm-kpi-label">Customer Acquisition</div>
              <div className="adm-kpi-value">{s.newCustomers ?? 0}</div>
            </div>
            <div className="adm-kpi-card">
              <div className="adm-kpi-label">Overdue Requests</div>
              <div className="adm-kpi-value" style={{ color: s.overdueCount > 0 ? '#b91c1c' : '#10271d' }}>
                {s.overdueCount ?? 0}
              </div>
            </div>
          </div>

          <div className="adm-grid-2">
            <div className="adm-card">
              <h3 className="adm-card-title" style={{ marginBottom: 12 }}>Service-Wise Enquiry Report</h3>
              <div className="adm-table-wrap">
                <table className="adm-table">
                  <thead>
                    <tr><th>Service</th><th>Total</th><th>Completed</th><th>Pending</th><th>Rejected/Cancelled</th></tr>
                  </thead>
                  <tbody>
                    {(report?.serviceReport || []).map((row) => (
                      <tr key={row.service}>
                        <td><strong>{row.service}</strong></td>
                        <td>{row.total}</td>
                        <td>{row.completed}</td>
                        <td>{row.pending}</td>
                        <td>{row.rejectedCancelled}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="adm-card">
              <h3 className="adm-card-title" style={{ marginBottom: 12 }}>Administrator Performance Report</h3>
              <div className="adm-table-wrap">
                <table className="adm-table">
                  <thead>
                    <tr><th>Administrator</th><th>Assigned</th><th>Completed</th><th>Pending</th><th>Tasks Done</th><th>Rate</th></tr>
                  </thead>
                  <tbody>
                    {(report?.adminPerformance || []).map((row) => (
                      <tr key={row.adminId}>
                        <td>
                          <strong>{row.name}</strong>
                          <div style={{ fontSize: '0.72rem', color: '#68726c' }}>{row.role}</div>
                        </td>
                        <td>{row.assignedCount}</td>
                        <td>{row.completedCount}</td>
                        <td>{row.pendingCount}</td>
                        <td>{row.tasksCompleted}</td>
                        <td><strong>{row.completionRate}%</strong></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="adm-grid-2">
            <div className="adm-card">
              <h3 className="adm-card-title" style={{ marginBottom: 12 }}>Daily / Monthly / Yearly Volume</h3>
              <div style={{ fontSize: '0.82rem', display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div>
                  <strong>Yearly:</strong>{' '}
                  {(report?.yearlyReport || []).map((y) => `${y.year}: ${y.count}`).join('  |  ') || '—'}
                </div>
                <div>
                  <strong>Monthly:</strong>{' '}
                  {(report?.monthlyReport || []).map((m) => `${m.month}: ${m.count}`).join('  |  ') || '—'}
                </div>
                <div>
                  <strong>Daily (Recent):</strong>{' '}
                  {(report?.dailyReport || []).slice(-10).map((d) => `${d.date}: ${d.count}`).join('  |  ') || '—'}
                </div>
                <div>
                  <strong>Customer Acquisition (Monthly):</strong>{' '}
                  {(report?.customerAcquisition || []).map((c) => `${c.month}: ${c.count}`).join('  |  ') || '—'}
                </div>
              </div>
            </div>

            <div className="adm-card">
              <h3 className="adm-card-title" style={{ marginBottom: 12 }}>Overdue Requests Report</h3>
              {(report?.overdueRequests || []).length === 0 ? (
                <p style={{ fontSize: '0.84rem', color: '#68726c' }}>No overdue requests in selected range.</p>
              ) : (
                <div className="adm-table-wrap">
                  <table className="adm-table">
                    <thead>
                      <tr><th>Ref ID</th><th>Client</th><th>Deadline</th><th>Assignee</th></tr>
                    </thead>
                    <tbody>
                      {report.overdueRequests.map((o) => (
                        <tr key={o.referenceId}>
                          <td><strong>{o.referenceId}</strong></td>
                          <td>{o.fullName}</td>
                          <td style={{ color: '#b91c1c', fontWeight: 600 }}>{formatDate(o.deadline)}</td>
                          <td>{o.assignedToName}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
