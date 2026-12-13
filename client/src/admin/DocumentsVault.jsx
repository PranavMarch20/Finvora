import React, { useState, useEffect, useCallback } from 'react';
import { Upload, Download, Trash2, RefreshCw, ShieldAlert, History, X } from 'lucide-react';
import { adminFetch, formatDateTime } from './api';

const CATEGORIES = [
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

export default function DocumentsVault({ permissions = [] }) {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [requestIdInput, setRequestIdInput] = useState('');
  const [customerIdInput, setCustomerIdInput] = useState('');
  const [uploadCategory, setUploadCategory] = useState('KYC & Identity');
  const [notes, setNotes] = useState('');
  const [file, setFile] = useState(null);
  const [historyDoc, setHistoryDoc] = useState(null);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');

  const canUpload = permissions.includes('documents:upload');
  const canVerify = permissions.includes('documents:verify');
  const canDelete = permissions.includes('documents:delete');

  const loadDocs = useCallback(async () => {
    setLoading(true);
    setErr('');
    try {
      const qs = new URLSearchParams({ category: categoryFilter, verificationStatus: statusFilter });
      const data = await adminFetch(`/api/admin/documents?${qs.toString()}`);
      setDocs(data.documents || []);
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, statusFilter]);

  useEffect(() => {
    loadDocs();
  }, [loadDocs]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return;
    setErr('');
    setMsg('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('requestId', requestIdInput.trim());
      fd.append('customerId', customerIdInput.trim());
      fd.append('category', uploadCategory);
      fd.append('notes', notes.trim());
      await adminFetch('/api/admin/documents', { method: 'POST', body: fd });
      setFile(null);
      setNotes('');
      setMsg('Document securely uploaded to private repository.');
      loadDocs();
    } catch (e2) {
      setErr(e2.message);
    }
  };

  const handleVerify = async (documentId, verificationStatus) => {
    try {
      await adminFetch(`/api/admin/documents/${documentId}`, {
        method: 'PATCH',
        body: JSON.stringify({ verificationStatus })
      });
      loadDocs();
    } catch (e) {
      setErr(e.message);
    }
  };

  const handleDelete = async (documentId) => {
    if (!window.confirm('Delete this document permanently from the private vault?')) return;
    try {
      await adminFetch(`/api/admin/documents/${documentId}`, { method: 'DELETE' });
      loadDocs();
    } catch (e) {
      setErr(e.message);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="adm-security-banner">
        <ShieldAlert size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
        <strong>Private Authenticated Document Vault:</strong> All files are stored outside public web paths and require administrator session verification. DSC PINs, private keys (.pfx/.p12/.key), OTPs, and passwords are strictly blocked.
      </div>

      {err && <div className="adm-alert adm-alert-err">{err}</div>}
      {msg && <div className="adm-alert adm-alert-ok">{msg}</div>}

      {canUpload && (
        <form onSubmit={handleUpload} className="adm-card">
          <h3 className="adm-card-title" style={{ marginBottom: 12 }}>Upload Customer / Request Document</h3>
          <div className="adm-grid-3">
            <div className="adm-field">
              <label>Request Reference ID (Optional)</label>
              <input className="adm-input" placeholder="e.g. FNV-..." value={requestIdInput} onChange={(e) => setRequestIdInput(e.target.value)} />
            </div>
            <div className="adm-field">
              <label>Customer ID (Optional)</label>
              <input className="adm-input" placeholder="e.g. CUS-..." value={customerIdInput} onChange={(e) => setCustomerIdInput(e.target.value)} />
            </div>
            <div className="adm-field">
              <label>Document Category</label>
              <select className="adm-select" value={uploadCategory} onChange={(e) => setUploadCategory(e.target.value)}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div className="adm-grid-2">
            <div className="adm-field">
              <label>File (PDF, Images, Office docs, CSV — max 10 MB)</label>
              <input type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} required />
            </div>
            <div className="adm-field">
              <label>Internal Notes</label>
              <input className="adm-input" placeholder="Document remarks..." value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
          </div>
          <button type="submit" className="adm-btn adm-btn-primary" disabled={!file}>
            <Upload size={14} />
            <span>Upload to Private Vault</span>
          </button>
        </form>
      )}

      <div className="adm-card">
        <div className="adm-toolbar" style={{ marginBottom: 14 }}>
          <div className="adm-filters-row">
            <select className="adm-select" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
              <option value="all">All Categories</option>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select className="adm-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All Verification States</option>
              {['Pending Review', 'Verified', 'Needs Re-upload', 'Rejected'].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <button type="button" className="adm-btn adm-btn-outline adm-btn-sm" onClick={loadDocs}>
            <RefreshCw size={14} />
            <span>Refresh</span>
          </button>
        </div>

        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Document</th>
                <th>Category</th>
                <th>Request / Customer</th>
                <th>Verification</th>
                <th>Uploaded By</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && docs.length === 0 ? (
                <tr><td colSpan={6}>Loading private documents...</td></tr>
              ) : docs.length === 0 ? (
                <tr><td colSpan={6}>No documents stored yet.</td></tr>
              ) : (
                docs.map((d) => (
                  <tr key={d.documentId}>
                    <td>
                      <strong>{d.originalName}</strong>
                      <div style={{ fontSize: '0.73rem', color: '#68726c' }}>
                        {d.documentId} • {Math.round((d.sizeBytes || 0) / 1024)} KB
                      </div>
                    </td>
                    <td>{d.category}</td>
                    <td>
                      <div>{d.requestRef || '—'}</div>
                      <div style={{ fontSize: '0.74rem', color: '#68726c' }}>{d.customerName || d.customerId || ''}</div>
                    </td>
                    <td>
                      {canVerify ? (
                        <select className="adm-select" value={d.verificationStatus} onChange={(e) => handleVerify(d.documentId, e.target.value)}>
                          {['Pending Review', 'Verified', 'Needs Re-upload', 'Rejected'].map((v) => (
                            <option key={v} value={v}>{v}</option>
                          ))}
                        </select>
                      ) : (
                        <span className="adm-badge adm-badge-gray">{d.verificationStatus}</span>
                      )}
                    </td>
                    <td>
                      <div>{d.uploadedByName}</div>
                      <div style={{ fontSize: '0.73rem', color: '#68726c' }}>{formatDateTime(d.createdAt)}</div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <a href={`/api/admin/documents/${d.documentId}/download`} className="adm-btn adm-btn-outline adm-btn-sm">
                          <Download size={13} />
                        </a>
                        <button type="button" className="adm-btn adm-btn-outline adm-btn-sm" onClick={() => setHistoryDoc(d)} title="History">
                          <History size={13} />
                        </button>
                        {canDelete && (
                          <button type="button" className="adm-btn adm-btn-danger adm-btn-sm" onClick={() => handleDelete(d.documentId)}>
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {historyDoc && (
        <div className="adm-modal-backdrop" onClick={() => setHistoryDoc(null)}>
          <div className="adm-modal" style={{ maxWidth: 560 }} onClick={(e) => e.stopPropagation()}>
            <div className="adm-modal-header">
              <h3 style={{ margin: 0, color: '#fff' }}>Document History — {historyDoc.originalName}</h3>
              <button type="button" className="adm-btn adm-btn-outline adm-btn-sm" onClick={() => setHistoryDoc(null)}>
                <X size={16} />
              </button>
            </div>
            <div className="adm-modal-body">
              {(historyDoc.history || []).map((h, i) => (
                <div key={i} style={{ padding: '8px 10px', borderLeft: '3px solid #123d2b', background: '#f8f9f8' }}>
                  <div style={{ fontWeight: 600, fontSize: '0.84rem' }}>{h.action} — {h.actorName}</div>
                  <div style={{ fontSize: '0.76rem', color: '#68726c' }}>{formatDateTime(h.timestamp)} • {h.notes}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
