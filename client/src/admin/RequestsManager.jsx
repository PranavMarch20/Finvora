import React, { useState, useEffect, useCallback } from 'react';
import {
  Search,
  RefreshCw,
  X,
  Archive,
  Trash2,
  Send,
  FileText,
  Clock,
  MessageSquare,
  Upload,
  Download,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import {
  adminFetch,
  formatDate,
  formatDateTime,
  getPriorityBadgeClass,
  getStatusBadgeClass
} from './api';

const DOC_CATEGORIES = [
  'KYC & Identity',
  'GST / Tax Returns',
  'Financial Statements',
  'Incorporation / MCA',
  'EPFO / ESIC',
  'DSC Application Docs',
  'Quotation / Proposal',
  'Deliverable / Final Report',
  'Other'
];

export default function RequestsManager({ permissions = [], admins = [], initialTargetId = '', onClearTarget }) {
  const [requests, setRequests] = useState([]);
  const [statuses, setStatuses] = useState([]);
  const [priorities, setPriorities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [assigneeFilter, setAssigneeFilter] = useState('all');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [includeArchived, setIncludeArchived] = useState(false);
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortDir, setSortDir] = useState('desc');

  const [selectedDetail, setSelectedDetail] = useState(null);
  const [detailTab, setDetailTab] = useState('overview'); // 'overview' | 'notes' | 'documents' | 'tasks' | 'communicate' | 'timeline'
  const [noteText, setNoteText] = useState('');
  const [commSubject, setCommSubject] = useState('');
  const [commMessage, setCommMessage] = useState('');
  const [commChannel, setCommChannel] = useState('Email');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDue, setTaskDue] = useState('');
  const [uploadCategory, setUploadCategory] = useState('Other');
  const [uploadFile, setUploadFile] = useState(null);
  const [actionMsg, setActionMsg] = useState('');
  const [actionErr, setActionErr] = useState('');

  const canUpdate = permissions.includes('requests:update');
  const canAssign = permissions.includes('requests:assign');
  const canNotes = permissions.includes('requests:notes');
  const canArchive = permissions.includes('requests:archive');
  const canDelete = permissions.includes('requests:delete');
  const canUploadDoc = permissions.includes('documents:upload');
  const canReadDoc = permissions.includes('documents:read');
  const canVerifyDoc = permissions.includes('documents:verify');
  const canWriteTask = permissions.includes('tasks:write');
  const canCommunicate = permissions.includes('communications:send');

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams({
        search,
        status: statusFilter,
        priority: priorityFilter,
        assignedTo: assigneeFilter,
        unreadOnly: String(unreadOnly),
        includeArchived: String(includeArchived),
        sortBy,
        sortDir
      });
      const data = await adminFetch(`/api/admin/requests?${qs.toString()}`);
      setRequests(data.requests || []);
      setStatuses(data.statuses || []);
      setPriorities(data.priorities || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, priorityFilter, assigneeFilter, unreadOnly, includeArchived, sortBy, sortDir]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const openDetail = useCallback(async (referenceId) => {
    setActionErr('');
    setActionMsg('');
    try {
      const data = await adminFetch(`/api/admin/requests/${referenceId}`);
      setSelectedDetail(data);
      setDetailTab('overview');
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    if (initialTargetId) {
      openDetail(initialTargetId);
      if (onClearTarget) onClearTarget();
    }
  }, [initialTargetId, openDetail, onClearTarget]);

  const handleUpdateField = async (referenceId, payload, msg = 'Updated request.') => {
    setActionErr('');
    setActionMsg('');
    try {
      await adminFetch(`/api/admin/requests/${referenceId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload)
      });
      setActionMsg(msg);
      await openDetail(referenceId);
      loadRequests();
    } catch (err) {
      setActionErr(err.message);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    setActionErr('');
    try {
      await adminFetch(`/api/admin/requests/${selectedDetail.request.referenceId}/notes`, {
        method: 'POST',
        body: JSON.stringify({ text: noteText })
      });
      setNoteText('');
      setActionMsg('Internal note saved (hidden from public).');
      await openDetail(selectedDetail.request.referenceId);
    } catch (err) {
      setActionErr(err.message);
    }
  };

  const handleSendComm = async (e) => {
    e.preventDefault();
    if (!commMessage.trim()) return;
    setActionErr('');
    try {
      const res = await adminFetch(`/api/admin/requests/${selectedDetail.request.referenceId}/communicate`, {
        method: 'POST',
        body: JSON.stringify({ channel: commChannel, subject: commSubject, message: commMessage })
      });
      setCommSubject('');
      setCommMessage('');
      setActionMsg(
        res.mailResult?.sent
          ? 'Email dispatched and logged to customer communication history.'
          : 'Communication logged to history (SMTP not configured — no external email sent).'
      );
      await openDetail(selectedDetail.request.referenceId);
    } catch (err) {
      setActionErr(err.message);
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!taskTitle.trim() || !taskDue) return;
    setActionErr('');
    try {
      await adminFetch('/api/admin/tasks', {
        method: 'POST',
        body: JSON.stringify({
          title: taskTitle,
          dueDate: taskDue,
          type: 'Follow-up',
          priority: selectedDetail.request.priority || 'Medium',
          assignedToId: selectedDetail.request.assignedToId || null,
          requestId: selectedDetail.request.referenceId,
          customerId: selectedDetail.request.customerId
        })
      });
      setTaskTitle('');
      setTaskDue('');
      setActionMsg('Follow-up task created.');
      await openDetail(selectedDetail.request.referenceId);
    } catch (err) {
      setActionErr(err.message);
    }
  };

  const handleUploadDoc = async (e) => {
    e.preventDefault();
    if (!uploadFile) return;
    setActionErr('');
    try {
      const fd = new FormData();
      fd.append('file', uploadFile);
      fd.append('requestId', selectedDetail.request.referenceId);
      fd.append('customerId', selectedDetail.request.customerId || '');
      fd.append('category', uploadCategory);
      await adminFetch('/api/admin/documents', {
        method: 'POST',
        body: fd
      });
      setUploadFile(null);
      setActionMsg('Document uploaded securely to private vault.');
      await openDetail(selectedDetail.request.referenceId);
    } catch (err) {
      setActionErr(err.message);
    }
  };

  const handleDeleteRequest = async (referenceId) => {
    if (!window.confirm(`Permanently delete request ${referenceId}? This action is audit logged.`)) return;
    try {
      await adminFetch(`/api/admin/requests/${referenceId}`, { method: 'DELETE' });
      setSelectedDetail(null);
      loadRequests();
    } catch (err) {
      setActionErr(err.message);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="adm-card">
        <div className="adm-toolbar">
          <div className="adm-filters-row">
            <div style={{ position: 'relative', minWidth: 220, flex: '1 1 220px' }}>
              <Search size={15} style={{ position: 'absolute', left: 10, top: 10, color: '#68726c' }} />
              <input
                type="text"
                className="adm-input"
                style={{ paddingLeft: 32, width: '100%' }}
                placeholder="Search Ref ID, name, email, phone, service..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select className="adm-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All Statuses</option>
              {statuses.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>

            <select className="adm-select" value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
              <option value="all">All Priorities</option>
              {priorities.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>

            <select className="adm-select" value={assigneeFilter} onChange={(e) => setAssigneeFilter(e.target.value)}>
              <option value="all">All Assignees</option>
              <option value="mine">Assigned to Me</option>
              <option value="unassigned">Unassigned</option>
              {admins.map((a) => (
                <option key={a.adminId} value={a.adminId}>{a.name}</option>
              ))}
            </select>

            <select
              className="adm-select"
              value={`${sortBy}:${sortDir}`}
              onChange={(e) => {
                const [f, d] = e.target.value.split(':');
                setSortBy(f);
                setSortDir(d);
              }}
            >
              <option value="createdAt:desc">Newest First</option>
              <option value="createdAt:asc">Oldest First</option>
              <option value="deadline:asc">Earliest Deadline</option>
              <option value="fullName:asc">Client Name (A-Z)</option>
              <option value="status:asc">Status</option>
            </select>

            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.8rem' }}>
              <input type="checkbox" checked={unreadOnly} onChange={(e) => setUnreadOnly(e.target.checked)} />
              Unread only
            </label>

            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.8rem' }}>
              <input type="checkbox" checked={includeArchived} onChange={(e) => setIncludeArchived(e.target.checked)} />
              Show archived
            </label>
          </div>

          <button type="button" className="adm-btn adm-btn-outline adm-btn-sm" onClick={loadRequests}>
            <RefreshCw size={14} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {error && <div className="adm-alert adm-alert-err">{error}</div>}

      <div className="adm-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="adm-table-wrap" style={{ border: 'none' }}>
          <table className="adm-table">
            <thead>
              <tr>
                <th>Ref ID</th>
                <th>Customer</th>
                <th>Service</th>
                <th>Status</th>
                <th>Priority</th>
                <th>Assigned Admin</th>
                <th>Deadline</th>
                <th>Submitted</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading && requests.length === 0 ? (
                <tr><td colSpan={9}>Loading service requests...</td></tr>
              ) : requests.length === 0 ? (
                <tr><td colSpan={9}>No service requests match the active filters.</td></tr>
              ) : (
                requests.map((r) => (
                  <tr key={r.referenceId} style={r.isUnread ? { background: 'rgba(184, 224, 74, 0.08)' } : undefined}>
                    <td>
                      <div style={{ fontWeight: 700, color: '#123d2b' }}>{r.referenceId}</div>
                      {r.isUnread && <span className="adm-badge adm-badge-green">Unread</span>}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{r.fullName}</div>
                      <div style={{ fontSize: '0.74rem', color: '#68726c' }}>{r.email}</div>
                      <div style={{ fontSize: '0.74rem', color: '#68726c' }}>{r.phone}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{r.serviceRequired}</div>
                      <div style={{ fontSize: '0.73rem', color: '#68726c' }}>{r.businessType}</div>
                    </td>
                    <td><span className={getStatusBadgeClass(r.status)}>{r.status}</span></td>
                    <td><span className={getPriorityBadgeClass(r.priority || 'Medium')}>{r.priority || 'Medium'}</span></td>
                    <td>{r.assignedToName || 'Unassigned'}</td>
                    <td>{formatDate(r.deadline)}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>{formatDateTime(r.createdAt)}</td>
                    <td>
                      <button
                        type="button"
                        className="adm-btn adm-btn-primary adm-btn-sm"
                        onClick={() => openDetail(r.referenceId)}
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedDetail && (
        <div className="adm-modal-backdrop" onClick={() => setSelectedDetail(null)}>
          <div className="adm-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="adm-modal-header">
              <div>
                <div style={{ fontSize: '0.72rem', color: '#b8e04a', fontWeight: 700, letterSpacing: '0.07em' }}>
                  SERVICE REQUEST LIFECYCLE • {selectedDetail.request.referenceId}
                </div>
                <h3 style={{ margin: '2px 0 0', color: '#ffffff', fontSize: '1.05rem' }}>
                  {selectedDetail.request.serviceRequired} — {selectedDetail.request.fullName}
                </h3>
              </div>
              <button
                type="button"
                className="adm-btn adm-btn-outline adm-btn-sm"
                onClick={() => setSelectedDetail(null)}
                aria-label="Close request modal"
              >
                <X size={16} />
              </button>
            </div>

            <div className="adm-modal-body">
              {actionErr && (
                <div className="adm-alert adm-alert-err"><AlertCircle size={15} /><span>{actionErr}</span></div>
              )}
              {actionMsg && (
                <div className="adm-alert adm-alert-ok"><CheckCircle2 size={15} /><span>{actionMsg}</span></div>
              )}

              <div className="adm-tabs">
                {[
                  ['overview', 'Overview & Workflow'],
                  ['notes', `Internal Notes (${(selectedDetail.request.internalNotes || []).length})`],
                  ['documents', `Documents (${(selectedDetail.documents || []).length})`],
                  ['tasks', `Tasks (${(selectedDetail.tasks || []).length})`],
                  ['communicate', 'Client Communication'],
                  ['timeline', `Timeline (${(selectedDetail.request.timeline || []).length})`]
                ].map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    className={`adm-tab ${detailTab === key ? 'active' : ''}`}
                    onClick={() => setDetailTab(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {detailTab === 'overview' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div className="adm-grid-3">
                    <div className="adm-field">
                      <label>Lifecycle Status</label>
                      <select
                        className="adm-select"
                        disabled={!canUpdate}
                        value={selectedDetail.request.status}
                        onChange={(e) =>
                          handleUpdateField(selectedDetail.request.referenceId, { status: e.target.value }, 'Status updated.')
                        }
                      >
                        {statuses.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>

                    <div className="adm-field">
                      <label>Priority</label>
                      <select
                        className="adm-select"
                        disabled={!canUpdate}
                        value={selectedDetail.request.priority || 'Medium'}
                        onChange={(e) =>
                          handleUpdateField(selectedDetail.request.referenceId, { priority: e.target.value }, 'Priority updated.')
                        }
                      >
                        {priorities.map((p) => (
                          <option key={p} value={p}>{p}</option>
                        ))}
                      </select>
                    </div>

                    <div className="adm-field">
                      <label>Assigned Administrator</label>
                      <select
                        className="adm-select"
                        disabled={!canAssign}
                        value={selectedDetail.request.assignedToId || ''}
                        onChange={(e) =>
                          handleUpdateField(
                            selectedDetail.request.referenceId,
                            { assignedToId: e.target.value || null },
                            'Assignment updated.'
                          )
                        }
                      >
                        <option value="">Unassigned</option>
                        {admins.filter((a) => a.isActive).map((a) => (
                          <option key={a.adminId} value={a.adminId}>
                            {a.name} ({a.role})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="adm-grid-2">
                    <div className="adm-field">
                      <label>Statutory / Target Deadline</label>
                      <input
                        type="date"
                        className="adm-input"
                        disabled={!canUpdate}
                        value={selectedDetail.request.deadline ? selectedDetail.request.deadline.slice(0, 10) : ''}
                        onChange={(e) =>
                          handleUpdateField(
                            selectedDetail.request.referenceId,
                            { deadline: e.target.value || null },
                            'Deadline updated.'
                          )
                        }
                      />
                    </div>
                    <div className="adm-field">
                      <label>Next Customer Follow-up</label>
                      <input
                        type="datetime-local"
                        className="adm-input"
                        disabled={!canUpdate}
                        value={
                          selectedDetail.request.nextFollowUpAt
                            ? new Date(selectedDetail.request.nextFollowUpAt).toISOString().slice(0, 16)
                            : ''
                        }
                        onChange={(e) =>
                          handleUpdateField(
                            selectedDetail.request.referenceId,
                            { nextFollowUpAt: e.target.value ? new Date(e.target.value).toISOString() : null },
                            'Follow-up scheduled.'
                          )
                        }
                      />
                    </div>
                  </div>

                  <div className="adm-card" style={{ background: '#f8f9f8' }}>
                    <h4 style={{ margin: '0 0 10px', fontSize: '0.88rem' }}>Customer & Submission Metadata</h4>
                    <div className="adm-grid-2" style={{ fontSize: '0.84rem', gap: 8 }}>
                      <div><strong>Full Name:</strong> {selectedDetail.request.fullName}</div>
                      <div><strong>Phone:</strong> {selectedDetail.request.phone}</div>
                      <div><strong>Email:</strong> {selectedDetail.request.email}</div>
                      <div><strong>Business Type:</strong> {selectedDetail.request.businessType}</div>
                      <div><strong>Form Type:</strong> {selectedDetail.request.formType || 'general'}</div>
                      <div><strong>Selected Package:</strong> {selectedDetail.request.selectedPackage || 'General'}</div>
                      <div><strong>CRM Customer ID:</strong> {selectedDetail.request.customerId || '—'}</div>
                      <div><strong>Submitted:</strong> {formatDateTime(selectedDetail.request.createdAt)}</div>
                    </div>
                    <div style={{ marginTop: 12 }}>
                      <strong style={{ fontSize: '0.82rem' }}>Submitted Requirement Details:</strong>
                      <pre
                        style={{
                          marginTop: 6,
                          padding: 12,
                          background: '#ffffff',
                          border: '1px solid #e5e8e6',
                          borderRadius: 6,
                          fontFamily: 'inherit',
                          fontSize: '0.83rem',
                          whiteSpace: 'pre-wrap'
                        }}
                      >
                        {selectedDetail.request.requirementDetails}
                      </pre>
                    </div>
                    {selectedDetail.request.serviceFormData && (
                      <div style={{ marginTop: 12 }}>
                        <strong style={{ fontSize: '0.82rem' }}>Structured Service Form Data:</strong>
                        <div className="adm-grid-2" style={{ marginTop: 6, gap: 6, fontSize: '0.82rem' }}>
                          {Object.entries(selectedDetail.request.serviceFormData).map(([k, v]) => (
                            <div key={k} style={{ background: '#fff', padding: '6px 10px', borderRadius: 4, border: '1px solid #e5e8e6' }}>
                              <span style={{ color: '#68726c', fontWeight: 600 }}>{k}:</span> {String(v || '—')}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                    {canUpdate && (
                      <button
                        type="button"
                        className="adm-btn adm-btn-outline adm-btn-sm"
                        onClick={() =>
                          handleUpdateField(
                            selectedDetail.request.referenceId,
                            { isUnread: !selectedDetail.request.isUnread },
                            selectedDetail.request.isUnread ? 'Marked as read.' : 'Marked as unread.'
                          )
                        }
                      >
                        {selectedDetail.request.isUnread ? 'Mark as Read' : 'Mark as Unread'}
                      </button>
                    )}
                    {canArchive && selectedDetail.request.status !== 'Archived' && (
                      <button
                        type="button"
                        className="adm-btn adm-btn-outline adm-btn-sm"
                        onClick={() =>
                          handleUpdateField(
                            selectedDetail.request.referenceId,
                            { status: 'Archived' },
                            'Request archived.'
                          )
                        }
                      >
                        <Archive size={14} />
                        <span>Archive Request</span>
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        className="adm-btn adm-btn-danger adm-btn-sm"
                        onClick={() => handleDeleteRequest(selectedDetail.request.referenceId)}
                      >
                        <Trash2 size={14} />
                        <span>Delete Permanently</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {detailTab === 'notes' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div className="adm-note-box">
                    <strong>Internal Only:</strong> Administrative notes stored here are strictly private and never visible to public visitors or customers.
                  </div>
                  {canNotes && (
                    <form onSubmit={handleAddNote} style={{ display: 'flex', gap: 8, flexDirection: 'column' }}>
                      <textarea
                        rows={3}
                        className="adm-textarea"
                        placeholder="Add internal review comments, fee estimation notes, or compliance observations..."
                        value={noteText}
                        onChange={(e) => setNoteText(e.target.value)}
                      />
                      <div>
                        <button type="submit" className="adm-btn adm-btn-primary adm-btn-sm">
                          <MessageSquare size={14} />
                          <span>Save Internal Note</span>
                        </button>
                      </div>
                    </form>
                  )}
                  {(selectedDetail.request.internalNotes || []).length === 0 ? (
                    <p style={{ fontSize: '0.84rem', color: '#68726c' }}>No internal notes added yet.</p>
                  ) : (
                    selectedDetail.request.internalNotes.map((n) => (
                      <div key={n.id} className="adm-card" style={{ padding: 12, background: '#fafafa' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', color: '#68726c', marginBottom: 4 }}>
                          <strong>{n.authorName}</strong>
                          <span>{formatDateTime(n.createdAt)}</span>
                        </div>
                        <div style={{ fontSize: '0.85rem', whiteSpace: 'pre-wrap' }}>{n.text}</div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {detailTab === 'documents' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div className="adm-security-banner">
                    Private Document Vault — Documents are accessible only to authorised administrators. Never upload DSC PINs, private keys (.pfx/.p12/.key), OTPs, or passwords.
                  </div>
                  {canUploadDoc && (
                    <form onSubmit={handleUploadDoc} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                      <select className="adm-select" value={uploadCategory} onChange={(e) => setUploadCategory(e.target.value)}>
                        {DOC_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                      <input type="file" onChange={(e) => setUploadFile(e.target.files?.[0] || null)} />
                      <button type="submit" className="adm-btn adm-btn-primary adm-btn-sm" disabled={!uploadFile}>
                        <Upload size={14} />
                        <span>Upload Document</span>
                      </button>
                    </form>
                  )}
                  {(selectedDetail.documents || []).length === 0 ? (
                    <p style={{ fontSize: '0.84rem', color: '#68726c' }}>No documents attached to this request yet.</p>
                  ) : (
                    <div className="adm-table-wrap">
                      <table className="adm-table">
                        <thead>
                          <tr>
                            <th>Document</th>
                            <th>Category</th>
                            <th>Verification</th>
                            <th>Uploaded By</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {selectedDetail.documents.map((d) => (
                            <tr key={d.documentId}>
                              <td>
                                <FileText size={13} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                                <strong>{d.originalName}</strong>
                                <div style={{ fontSize: '0.72rem', color: '#68726c' }}>{Math.round((d.sizeBytes || 0) / 1024)} KB</div>
                              </td>
                              <td>{d.category}</td>
                              <td>
                                {canVerifyDoc ? (
                                  <select
                                    className="adm-select"
                                    value={d.verificationStatus}
                                    onChange={async (e) => {
                                      await adminFetch(`/api/admin/documents/${d.documentId}`, {
                                        method: 'PATCH',
                                        body: JSON.stringify({ verificationStatus: e.target.value })
                                      });
                                      openDetail(selectedDetail.request.referenceId);
                                    }}
                                  >
                                    {['Pending Review', 'Verified', 'Needs Re-upload', 'Rejected'].map((v) => (
                                      <option key={v} value={v}>{v}</option>
                                    ))}
                                  </select>
                                ) : (
                                  <span className="adm-badge adm-badge-gray">{d.verificationStatus}</span>
                                )}
                              </td>
                              <td>{d.uploadedByName}</td>
                              <td>
                                {canReadDoc && (
                                  <a
                                    href={`/api/admin/documents/${d.documentId}/download`}
                                    className="adm-btn adm-btn-outline adm-btn-sm"
                                  >
                                    <Download size={13} />
                                    <span>Download</span>
                                  </a>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {detailTab === 'tasks' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {canWriteTask && (
                    <form onSubmit={handleCreateTask} style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                      <input
                        type="text"
                        className="adm-input"
                        style={{ flex: '1 1 240px' }}
                        placeholder="Follow-up or compliance task title..."
                        value={taskTitle}
                        onChange={(e) => setTaskTitle(e.target.value)}
                        required
                      />
                      <input
                        type="datetime-local"
                        className="adm-input"
                        value={taskDue}
                        onChange={(e) => setTaskDue(e.target.value)}
                        required
                      />
                      <button type="submit" className="adm-btn adm-btn-primary adm-btn-sm">
                        <Clock size={14} />
                        <span>Add Follow-up Task</span>
                      </button>
                    </form>
                  )}
                  {(selectedDetail.tasks || []).length === 0 ? (
                    <p style={{ fontSize: '0.84rem', color: '#68726c' }}>No linked tasks yet.</p>
                  ) : (
                    selectedDetail.tasks.map((t) => (
                      <div key={t.taskId} className="adm-card" style={{ padding: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <div style={{ fontWeight: 600 }}>{t.title}</div>
                          <div style={{ fontSize: '0.75rem', color: '#68726c' }}>
                            Due {formatDateTime(t.dueDate)} • Assigned: {t.assignedToName}
                          </div>
                        </div>
                        <span className={t.status === 'Completed' ? 'adm-badge adm-badge-green' : 'adm-badge adm-badge-amber'}>
                          {t.status}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}

              {detailTab === 'communicate' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div className="adm-security-banner">
                    Send an external update to <strong>{selectedDetail.request.email}</strong> or record a phone/WhatsApp call. Internal notes are never included.
                  </div>
                  {canCommunicate ? (
                    <form onSubmit={handleSendComm} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <div className="adm-grid-2">
                        <div className="adm-field">
                          <label>Channel</label>
                          <select className="adm-select" value={commChannel} onChange={(e) => setCommChannel(e.target.value)}>
                            <option value="Email">Email (dispatches via SMTP if configured)</option>
                            <option value="Phone">Phone Call Log</option>
                            <option value="WhatsApp">WhatsApp Update Log</option>
                          </select>
                        </div>
                        <div className="adm-field">
                          <label>Subject / Topic</label>
                          <input
                            type="text"
                            className="adm-input"
                            placeholder={`Update on ${selectedDetail.request.referenceId}`}
                            value={commSubject}
                            onChange={(e) => setCommSubject(e.target.value)}
                          />
                        </div>
                      </div>
                      <textarea
                        rows={4}
                        className="adm-textarea"
                        placeholder="Write message or call summary for the customer..."
                        value={commMessage}
                        onChange={(e) => setCommMessage(e.target.value)}
                        required
                      />
                      <div>
                        <button type="submit" className="adm-btn adm-btn-primary">
                          <Send size={14} />
                          <span>{commChannel === 'Email' ? 'Send & Log Communication' : 'Record Communication'}</span>
                        </button>
                      </div>
                    </form>
                  ) : (
                    <p style={{ fontSize: '0.84rem', color: '#68726c' }}>You do not have permission to send customer communications.</p>
                  )}
                </div>
              )}

              {detailTab === 'timeline' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {(selectedDetail.request.timeline || []).slice().reverse().map((ev) => (
                    <div key={ev.id} style={{ padding: '10px 12px', borderLeft: '3px solid #123d2b', background: '#f8f9f8', borderRadius: 4 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                        <strong>{ev.action}</strong>
                        <span style={{ color: '#68726c' }}>{formatDateTime(ev.timestamp)}</span>
                      </div>
                      <div style={{ fontSize: '0.82rem', color: '#47504b', marginTop: 2 }}>
                        {ev.details} — <em>{ev.actorName}</em>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
