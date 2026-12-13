import React, { useState, useEffect, useCallback } from 'react';
import { Search, Plus, X, RefreshCw, MessageSquare, Phone, CheckCircle2, AlertCircle } from 'lucide-react';
import { adminFetch, formatDateTime, getStatusBadgeClass } from './api';

export default function CustomersCRM({ permissions = [], onOpenRequest }) {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selected, setSelected] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [newCustomer, setNewCustomer] = useState({
    fullName: '',
    email: '',
    phone: '',
    organizationName: '',
    businessType: 'Startups, LLPs & Companies',
    gstin: '',
    pan: '',
    cityState: '',
    classification: 'Standard',
    status: 'Active'
  });
  const [noteText, setNoteText] = useState('');
  const [commForm, setCommForm] = useState({ channel: 'Phone', direction: 'Outbound', subject: '', summary: '', sendEmail: false });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const canWrite = permissions.includes('customers:write');
  const canComm = permissions.includes('communications:send');

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setErr('');
    try {
      const qs = new URLSearchParams({ search, status: statusFilter });
      const data = await adminFetch(`/api/admin/customers?${qs.toString()}`);
      setCustomers(data.customers || []);
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const openProfile = async (customerId) => {
    setErr('');
    setMsg('');
    try {
      const data = await adminFetch(`/api/admin/customers/${customerId}`);
      setSelected(data);
    } catch (e) {
      setErr(e.message);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      await adminFetch('/api/admin/customers', {
        method: 'POST',
        body: JSON.stringify(newCustomer)
      });
      setCreateOpen(false);
      setNewCustomer({
        fullName: '',
        email: '',
        phone: '',
        organizationName: '',
        businessType: 'Startups, LLPs & Companies',
        gstin: '',
        pan: '',
        cityState: '',
        classification: 'Standard',
        status: 'Active'
      });
      loadCustomers();
    } catch (e2) {
      setErr(e2.message);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      const c = selected.customer;
      await adminFetch(`/api/admin/customers/${c.customerId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          fullName: c.fullName,
          email: c.email,
          phone: c.phone,
          organizationName: c.organizationName,
          businessType: c.businessType,
          gstin: c.gstin,
          pan: c.pan,
          cityState: c.cityState,
          status: c.status,
          classification: c.classification
        })
      });
      setMsg('Customer profile updated.');
      loadCustomers();
    } catch (e2) {
      setErr(e2.message);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    try {
      await adminFetch(`/api/admin/customers/${selected.customer.customerId}/notes`, {
        method: 'POST',
        body: JSON.stringify({ text: noteText })
      });
      setNoteText('');
      openProfile(selected.customer.customerId);
    } catch (e2) {
      setErr(e2.message);
    }
  };

  const handleLogComm = async (e) => {
    e.preventDefault();
    if (!commForm.summary.trim()) return;
    try {
      await adminFetch(`/api/admin/customers/${selected.customer.customerId}/communications`, {
        method: 'POST',
        body: JSON.stringify(commForm)
      });
      setCommForm({ channel: 'Phone', direction: 'Outbound', subject: '', summary: '', sendEmail: false });
      openProfile(selected.customer.customerId);
    } catch (e2) {
      setErr(e2.message);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="adm-card">
        <div className="adm-toolbar">
          <div className="adm-filters-row">
            <div style={{ position: 'relative', flex: '1 1 240px' }}>
              <Search size={15} style={{ position: 'absolute', left: 10, top: 10, color: '#68726c' }} />
              <input
                type="text"
                className="adm-input"
                style={{ paddingLeft: 32, width: '100%' }}
                placeholder="Search customer ID, name, email, phone, organisation, GSTIN..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select className="adm-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All Statuses</option>
              {['Lead', 'Active', 'On Hold', 'Inactive', 'VIP'].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="adm-btn adm-btn-outline adm-btn-sm" onClick={loadCustomers}>
              <RefreshCw size={14} />
              <span>Refresh</span>
            </button>
            {canWrite && (
              <button type="button" className="adm-btn adm-btn-primary adm-btn-sm" onClick={() => setCreateOpen(true)}>
                <Plus size={14} />
                <span>Add Customer</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {err && <div className="adm-alert adm-alert-err"><AlertCircle size={15} /><span>{err}</span></div>}

      <div className="adm-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="adm-table-wrap" style={{ border: 'none' }}>
          <table className="adm-table">
            <thead>
              <tr>
                <th>Customer ID</th>
                <th>Name & Organisation</th>
                <th>Contact</th>
                <th>Business Type</th>
                <th>Status</th>
                <th>Requests</th>
                <th>Docs / Tasks</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading && customers.length === 0 ? (
                <tr><td colSpan={8}>Loading customer profiles...</td></tr>
              ) : customers.length === 0 ? (
                <tr><td colSpan={8}>No customer records found.</td></tr>
              ) : (
                customers.map((c) => (
                  <tr key={c.customerId}>
                    <td><strong>{c.customerId}</strong></td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{c.fullName}</div>
                      {c.organizationName && <div style={{ fontSize: '0.75rem', color: '#123d2b' }}>{c.organizationName}</div>}
                      {c.gstin && <div style={{ fontSize: '0.72rem', color: '#68726c' }}>GSTIN: {c.gstin}</div>}
                    </td>
                    <td>
                      <div>{c.email}</div>
                      <div style={{ fontSize: '0.75rem', color: '#68726c' }}>{c.phone}</div>
                    </td>
                    <td>
                      <div>{c.businessType}</div>
                      <span className="adm-badge adm-badge-gray">{c.classification}</span>
                    </td>
                    <td>
                      <span className={`adm-badge ${c.status === 'VIP' ? 'adm-badge-purple' : c.status === 'Active' ? 'adm-badge-green' : 'adm-badge-amber'}`}>
                        {c.status}
                      </span>
                    </td>
                    <td>
                      <strong>{c.totalRequests}</strong> total ({c.activeRequests} active)
                    </td>
                    <td>{c.documentCount} docs • {c.openTaskCount} tasks</td>
                    <td>
                      <button type="button" className="adm-btn adm-btn-primary adm-btn-sm" onClick={() => openProfile(c.customerId)}>
                        Open Profile
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {createOpen && (
        <div className="adm-modal-backdrop" onClick={() => setCreateOpen(false)}>
          <div className="adm-modal" style={{ maxWidth: 620 }} onClick={(e) => e.stopPropagation()}>
            <div className="adm-modal-header">
              <h3 style={{ margin: 0, color: '#fff' }}>New CRM Customer Profile</h3>
              <button type="button" className="adm-btn adm-btn-outline adm-btn-sm" onClick={() => setCreateOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleCreate} className="adm-modal-body">
              <div className="adm-grid-2">
                <div className="adm-field">
                  <label>Full Name *</label>
                  <input className="adm-input" required value={newCustomer.fullName} onChange={(e) => setNewCustomer({ ...newCustomer, fullName: e.target.value })} />
                </div>
                <div className="adm-field">
                  <label>Email *</label>
                  <input type="email" className="adm-input" required value={newCustomer.email} onChange={(e) => setNewCustomer({ ...newCustomer, email: e.target.value })} />
                </div>
                <div className="adm-field">
                  <label>Phone *</label>
                  <input className="adm-input" required value={newCustomer.phone} onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })} />
                </div>
                <div className="adm-field">
                  <label>Organisation Name</label>
                  <input className="adm-input" value={newCustomer.organizationName} onChange={(e) => setNewCustomer({ ...newCustomer, organizationName: e.target.value })} />
                </div>
                <div className="adm-field">
                  <label>Business Type</label>
                  <select className="adm-select" value={newCustomer.businessType} onChange={(e) => setNewCustomer({ ...newCustomer, businessType: e.target.value })}>
                    <option>Individuals & Freelancers</option>
                    <option>Proprietors & Partnerships</option>
                    <option>Startups, LLPs & Companies</option>
                    <option>SMEs & Manufacturers</option>
                    <option>Other Business Entity</option>
                  </select>
                </div>
                <div className="adm-field">
                  <label>City / State</label>
                  <input className="adm-input" value={newCustomer.cityState} onChange={(e) => setNewCustomer({ ...newCustomer, cityState: e.target.value })} />
                </div>
                <div className="adm-field">
                  <label>GSTIN</label>
                  <input className="adm-input" value={newCustomer.gstin} onChange={(e) => setNewCustomer({ ...newCustomer, gstin: e.target.value })} />
                </div>
                <div className="adm-field">
                  <label>PAN</label>
                  <input className="adm-input" value={newCustomer.pan} onChange={(e) => setNewCustomer({ ...newCustomer, pan: e.target.value })} />
                </div>
              </div>
              <button type="submit" className="adm-btn adm-btn-primary">Create Customer Profile</button>
            </form>
          </div>
        </div>
      )}

      {selected && (
        <div className="adm-modal-backdrop" onClick={() => setSelected(null)}>
          <div className="adm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="adm-modal-header">
              <div>
                <div style={{ fontSize: '0.72rem', color: '#b8e04a', fontWeight: 700 }}>
                  CUSTOMER PROFILE • {selected.customer.customerId}
                </div>
                <h3 style={{ margin: '2px 0 0', color: '#fff' }}>{selected.customer.fullName}</h3>
              </div>
              <button type="button" className="adm-btn adm-btn-outline adm-btn-sm" onClick={() => setSelected(null)}>
                <X size={16} />
              </button>
            </div>
            <div className="adm-modal-body">
              {msg && <div className="adm-alert adm-alert-ok"><CheckCircle2 size={15} /><span>{msg}</span></div>}

              <form onSubmit={handleSaveProfile} className="adm-card" style={{ background: '#f8f9f8' }}>
                <div className="adm-grid-3">
                  <div className="adm-field">
                    <label>Full Name</label>
                    <input
                      className="adm-input"
                      disabled={!canWrite}
                      value={selected.customer.fullName}
                      onChange={(e) => setSelected({ ...selected, customer: { ...selected.customer, fullName: e.target.value } })}
                    />
                  </div>
                  <div className="adm-field">
                    <label>Email</label>
                    <input
                      className="adm-input"
                      disabled={!canWrite}
                      value={selected.customer.email}
                      onChange={(e) => setSelected({ ...selected, customer: { ...selected.customer, email: e.target.value } })}
                    />
                  </div>
                  <div className="adm-field">
                    <label>Phone</label>
                    <input
                      className="adm-input"
                      disabled={!canWrite}
                      value={selected.customer.phone}
                      onChange={(e) => setSelected({ ...selected, customer: { ...selected.customer, phone: e.target.value } })}
                    />
                  </div>
                  <div className="adm-field">
                    <label>Organisation</label>
                    <input
                      className="adm-input"
                      disabled={!canWrite}
                      value={selected.customer.organizationName || ''}
                      onChange={(e) => setSelected({ ...selected, customer: { ...selected.customer, organizationName: e.target.value } })}
                    />
                  </div>
                  <div className="adm-field">
                    <label>GSTIN</label>
                    <input
                      className="adm-input"
                      disabled={!canWrite}
                      value={selected.customer.gstin || ''}
                      onChange={(e) => setSelected({ ...selected, customer: { ...selected.customer, gstin: e.target.value } })}
                    />
                  </div>
                  <div className="adm-field">
                    <label>PAN</label>
                    <input
                      className="adm-input"
                      disabled={!canWrite}
                      value={selected.customer.pan || ''}
                      onChange={(e) => setSelected({ ...selected, customer: { ...selected.customer, pan: e.target.value } })}
                    />
                  </div>
                  <div className="adm-field">
                    <label>Status</label>
                    <select
                      className="adm-select"
                      disabled={!canWrite}
                      value={selected.customer.status}
                      onChange={(e) => setSelected({ ...selected, customer: { ...selected.customer, status: e.target.value } })}
                    >
                      {['Lead', 'Active', 'On Hold', 'Inactive', 'VIP'].map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="adm-field">
                    <label>Classification</label>
                    <input
                      className="adm-input"
                      disabled={!canWrite}
                      value={selected.customer.classification || ''}
                      onChange={(e) => setSelected({ ...selected, customer: { ...selected.customer, classification: e.target.value } })}
                    />
                  </div>
                  <div className="adm-field">
                    <label>City / State</label>
                    <input
                      className="adm-input"
                      disabled={!canWrite}
                      value={selected.customer.cityState || ''}
                      onChange={(e) => setSelected({ ...selected, customer: { ...selected.customer, cityState: e.target.value } })}
                    />
                  </div>
                </div>
                {canWrite && (
                  <button type="submit" className="adm-btn adm-btn-primary adm-btn-sm">Save Customer Profile</button>
                )}
              </form>

              <div>
                <h4 style={{ margin: '0 0 8px' }}>Associated Service Requests ({selected.requests.length})</h4>
                <div className="adm-table-wrap">
                  <table className="adm-table">
                    <thead>
                      <tr><th>Ref ID</th><th>Service</th><th>Status</th><th>Submitted</th><th>Open</th></tr>
                    </thead>
                    <tbody>
                      {selected.requests.map((r) => (
                        <tr key={r.referenceId}>
                          <td><strong>{r.referenceId}</strong></td>
                          <td>{r.serviceRequired}</td>
                          <td><span className={getStatusBadgeClass(r.status)}>{r.status}</span></td>
                          <td>{formatDateTime(r.createdAt)}</td>
                          <td>
                            <button
                              type="button"
                              className="adm-btn adm-btn-outline adm-btn-sm"
                              onClick={() => {
                                setSelected(null);
                                if (onOpenRequest) onOpenRequest(r.referenceId);
                              }}
                            >
                              View Request
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="adm-grid-2">
                <div className="adm-card">
                  <h4 style={{ margin: '0 0 10px' }}>Communication & Follow-up Log</h4>
                  {canComm && (
                    <form onSubmit={handleLogComm} style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <select className="adm-select" value={commForm.channel} onChange={(e) => setCommForm({ ...commForm, channel: e.target.value })}>
                          <option>Phone</option><option>Email</option><option>WhatsApp</option><option>Meeting</option>
                        </select>
                        <select className="adm-select" value={commForm.direction} onChange={(e) => setCommForm({ ...commForm, direction: e.target.value })}>
                          <option>Outbound</option><option>Inbound</option>
                        </select>
                      </div>
                      <input
                        className="adm-input"
                        placeholder="Subject"
                        value={commForm.subject}
                        onChange={(e) => setCommForm({ ...commForm, subject: e.target.value })}
                      />
                      <textarea
                        rows={2}
                        className="adm-textarea"
                        placeholder="Summary of conversation or follow-up..."
                        value={commForm.summary}
                        onChange={(e) => setCommForm({ ...commForm, summary: e.target.value })}
                      />
                      {commForm.channel === 'Email' && (
                        <label style={{ fontSize: '0.78rem', display: 'flex', gap: 6, alignItems: 'center' }}>
                          <input type="checkbox" checked={commForm.sendEmail} onChange={(e) => setCommForm({ ...commForm, sendEmail: e.target.checked })} />
                          Also dispatch email to customer
                        </label>
                      )}
                      <button type="submit" className="adm-btn adm-btn-primary adm-btn-sm">
                        <Phone size={13} />
                        <span>Log Communication</span>
                      </button>
                    </form>
                  )}
                  {(selected.customer.communicationLog || []).length === 0 ? (
                    <p style={{ fontSize: '0.8rem', color: '#68726c' }}>No communications recorded yet.</p>
                  ) : (
                    selected.customer.communicationLog.map((log) => (
                      <div key={log.id} style={{ padding: '8px 0', borderBottom: '1px solid #f1f3f2', fontSize: '0.8rem' }}>
                        <div><strong>{log.channel} ({log.direction})</strong> — {log.subject || 'Update'}</div>
                        <div style={{ color: '#47504b' }}>{log.summary}</div>
                        <div style={{ fontSize: '0.72rem', color: '#858f89' }}>{log.actorName} • {formatDateTime(log.createdAt)}</div>
                      </div>
                    ))
                  )}
                </div>

                <div className="adm-card">
                  <h4 style={{ margin: '0 0 10px' }}>Internal Customer Notes</h4>
                  {canWrite && (
                    <form onSubmit={handleAddNote} style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
                      <textarea
                        rows={2}
                        className="adm-textarea"
                        placeholder="Private internal CRM note..."
                        value={noteText}
                        onChange={(e) => setNoteText(e.target.value)}
                      />
                      <button type="submit" className="adm-btn adm-btn-outline adm-btn-sm">
                        <MessageSquare size={13} />
                        <span>Save Note</span>
                      </button>
                    </form>
                  )}
                  {(selected.customer.internalNotes || []).length === 0 ? (
                    <p style={{ fontSize: '0.8rem', color: '#68726c' }}>No internal notes yet.</p>
                  ) : (
                    selected.customer.internalNotes.map((n) => (
                      <div key={n.id} style={{ padding: '8px 0', borderBottom: '1px solid #f1f3f2', fontSize: '0.8rem' }}>
                        <div><strong>{n.authorName}</strong> <span style={{ color: '#858f89' }}>• {formatDateTime(n.createdAt)}</span></div>
                        <div>{n.text}</div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
