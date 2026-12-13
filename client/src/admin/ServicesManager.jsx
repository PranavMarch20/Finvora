import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Edit3, X, RefreshCw, CheckCircle2, AlertCircle } from 'lucide-react';
import { adminFetch } from './api';

export default function ServicesManager({ permissions = [] }) {
  const [categories, setCategories] = useState([]);
  const [packages, setPackages] = useState([]);
  const [statsByService, setStatsByService] = useState({});
  const [tab, setTab] = useState('services'); // 'services' | 'packages'
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');

  const [newCat, setNewCat] = useState({ title: '', tagline: '' });
  const [newService, setNewService] = useState({ categoryId: 'accounting', name: '', description: '', startingPrice: 'Custom Quote' });
  const [editingService, setEditingService] = useState(null);
  const [editingPackage, setEditingPackage] = useState(null);

  const canWrite = permissions.includes('services:write');

  const loadData = useCallback(async () => {
    setLoading(true);
    setErr('');
    try {
      const data = await adminFetch('/api/admin/services');
      setCategories(data.categories || []);
      setPackages(data.packages || []);
      setStatsByService(data.statsByService || {});
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAddCategory = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await adminFetch('/api/admin/services/categories', {
        method: 'POST',
        body: JSON.stringify(newCat)
      });
      setNewCat({ title: '', tagline: '' });
      setMsg('Service category added.');
      loadData();
    } catch (e2) {
      setErr(e2.message);
    }
  };

  const handleToggleCategory = async (cat) => {
    try {
      await adminFetch(`/api/admin/services/categories/${cat.categoryId}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !cat.isActive })
      });
      loadData();
    } catch (e) {
      setErr(e.message);
    }
  };

  const handleAddService = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await adminFetch('/api/admin/services/items', {
        method: 'POST',
        body: JSON.stringify(newService)
      });
      setNewService({ categoryId: categories[0]?.categoryId || 'accounting', name: '', description: '', startingPrice: 'Custom Quote' });
      setMsg('New service added to catalog.');
      loadData();
    } catch (e2) {
      setErr(e2.message);
    }
  };

  const handleToggleService = async (srv) => {
    try {
      await adminFetch(`/api/admin/services/items/${srv.serviceId}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !srv.isActive })
      });
      loadData();
    } catch (e) {
      setErr(e.message);
    }
  };

  const handleSaveServiceEdit = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      await adminFetch(`/api/admin/services/items/${editingService.serviceId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: editingService.name,
          description: editingService.description,
          startingPrice: editingService.startingPrice,
          isActive: editingService.isActive,
          formFields: editingService.formFields || []
        })
      });
      setEditingService(null);
      setMsg('Service details & custom form fields updated.');
      loadData();
    } catch (e2) {
      setErr(e2.message);
    }
  };

  const handleSavePackage = async (e) => {
    e.preventDefault();
    try {
      await adminFetch(`/api/admin/packages/${editingPackage.packageId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: editingPackage.name,
          price: editingPackage.price,
          period: editingPackage.period,
          tagline: editingPackage.tagline,
          features: editingPackage.featuresText.split('\n').map((l) => l.trim()).filter(Boolean),
          recommended: editingPackage.recommended,
          isActive: editingPackage.isActive
        })
      });
      setEditingPackage(null);
      setMsg('Package pricing updated.');
      loadData();
    } catch (e2) {
      setErr(e2.message);
    }
  };

  const addCustomFormField = () => {
    const id = `custom_${Date.now().toString(36)}`;
    setEditingService((prev) => ({
      ...prev,
      formFields: [
        ...(prev.formFields || []),
        { id, label: 'Additional Detail', type: 'text', required: false, placeholder: '', options: [] }
      ]
    }));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="adm-toolbar">
        <div className="adm-tabs" style={{ borderBottom: 'none' }}>
          <button type="button" className={`adm-tab ${tab === 'services' ? 'active' : ''}`} onClick={() => setTab('services')}>
            Categories, Services & Forms
          </button>
          <button type="button" className={`adm-tab ${tab === 'packages' ? 'active' : ''}`} onClick={() => setTab('packages')}>
            Pricing Packages
          </button>
        </div>
        <button type="button" className="adm-btn adm-btn-outline adm-btn-sm" onClick={loadData}>
          <RefreshCw size={14} />
          <span>Refresh</span>
        </button>
      </div>

      {err && <div className="adm-alert adm-alert-err"><AlertCircle size={15} /><span>{err}</span></div>}
      {msg && <div className="adm-alert adm-alert-ok"><CheckCircle2 size={15} /><span>{msg}</span></div>}

      {tab === 'services' && (
        <>
          {canWrite && (
            <div className="adm-grid-2">
              <form onSubmit={handleAddCategory} className="adm-card">
                <h3 className="adm-card-title" style={{ marginBottom: 12 }}>Add Service Category</h3>
                <div className="adm-field">
                  <label>Category Title *</label>
                  <input className="adm-input" required value={newCat.title} onChange={(e) => setNewCat({ ...newCat, title: e.target.value })} placeholder="e.g. INTERNATIONAL TAX" />
                </div>
                <div className="adm-field">
                  <label>Tagline</label>
                  <input className="adm-input" value={newCat.tagline} onChange={(e) => setNewCat({ ...newCat, tagline: e.target.value })} placeholder="Short category tagline" />
                </div>
                <button type="submit" className="adm-btn adm-btn-primary adm-btn-sm"><Plus size={14} /><span>Add Category</span></button>
              </form>

              <form onSubmit={handleAddService} className="adm-card">
                <h3 className="adm-card-title" style={{ marginBottom: 12 }}>Add Individual Service</h3>
                <div className="adm-grid-2">
                  <div className="adm-field">
                    <label>Category *</label>
                    <select className="adm-select" value={newService.categoryId} onChange={(e) => setNewService({ ...newService, categoryId: e.target.value })}>
                      {categories.map((c) => <option key={c.categoryId} value={c.categoryId}>{c.title}</option>)}
                    </select>
                  </div>
                  <div className="adm-field">
                    <label>Starting Price</label>
                    <input className="adm-input" value={newService.startingPrice} onChange={(e) => setNewService({ ...newService, startingPrice: e.target.value })} />
                  </div>
                </div>
                <div className="adm-field">
                  <label>Service Name *</label>
                  <input className="adm-input" required value={newService.name} onChange={(e) => setNewService({ ...newService, name: e.target.value })} />
                </div>
                <div className="adm-field">
                  <label>Description</label>
                  <input className="adm-input" value={newService.description} onChange={(e) => setNewService({ ...newService, description: e.target.value })} />
                </div>
                <button type="submit" className="adm-btn adm-btn-primary adm-btn-sm"><Plus size={14} /><span>Add Service</span></button>
              </form>
            </div>
          )}

          {loading ? (
            <div className="adm-card">Loading service catalog...</div>
          ) : (
            categories.map((cat) => (
              <div key={cat.categoryId} className="adm-card">
                <div className="adm-card-head">
                  <div>
                    <div style={{ fontSize: '0.72rem', color: '#68726c', fontWeight: 700 }}>CATEGORY {cat.number}</div>
                    <h3 className="adm-card-title">{cat.title}</h3>
                    <div style={{ fontSize: '0.8rem', color: '#47504b' }}>{cat.tagline}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <span className={`adm-badge ${cat.isActive !== false ? 'adm-badge-green' : 'adm-badge-gray'}`}>
                      {cat.isActive !== false ? 'Active' : 'Inactive'}
                    </span>
                    {canWrite && (
                      <button type="button" className="adm-btn adm-btn-outline adm-btn-sm" onClick={() => handleToggleCategory(cat)}>
                        {cat.isActive !== false ? 'Deactivate' : 'Activate'}
                      </button>
                    )}
                  </div>
                </div>

                <div className="adm-table-wrap">
                  <table className="adm-table">
                    <thead>
                      <tr>
                        <th>Service Name</th>
                        <th>Description</th>
                        <th>Pricing</th>
                        <th>Requests</th>
                        <th>Form Fields</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(cat.services || []).map((srv) => {
                        const reqCount = statsByService[(srv.name || '').toLowerCase()] || 0;
                        return (
                          <tr key={srv.serviceId}>
                            <td><strong>{srv.name}</strong></td>
                            <td style={{ maxWidth: 320, fontSize: '0.8rem', color: '#47504b' }}>{srv.description}</td>
                            <td>{srv.startingPrice || 'Custom Quote'}</td>
                            <td><span className="adm-badge adm-badge-forest">{reqCount}</span></td>
                            <td>
                              {(srv.formFields || []).length > 0 ? `${srv.formFields.length} custom` : 'Built-in'}
                            </td>
                            <td>
                              <span className={`adm-badge ${srv.isActive !== false ? 'adm-badge-green' : 'adm-badge-gray'}`}>
                                {srv.isActive !== false ? 'Active' : 'Hidden'}
                              </span>
                            </td>
                            <td>
                              {canWrite && (
                                <div style={{ display: 'flex', gap: 6 }}>
                                  <button type="button" className="adm-btn adm-btn-outline adm-btn-sm" onClick={() => setEditingService({ ...srv })}>
                                    <Edit3 size={13} />
                                    <span>Edit / Form</span>
                                  </button>
                                  <button type="button" className="adm-btn adm-btn-outline adm-btn-sm" onClick={() => handleToggleService(srv)}>
                                    {srv.isActive !== false ? 'Deactivate' : 'Activate'}
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ))
          )}
        </>
      )}

      {tab === 'packages' && (
        <div className="adm-grid-3">
          {packages.map((pkg) => (
            <div key={pkg.packageId} className="adm-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 className="adm-card-title">{pkg.name}</h3>
                <span className={`adm-badge ${pkg.isActive !== false ? 'adm-badge-green' : 'adm-badge-gray'}`}>
                  {pkg.isActive !== false ? 'Active' : 'Hidden'}
                </span>
              </div>
              <div style={{ fontSize: '1.35rem', fontWeight: 700, color: '#123d2b' }}>
                {pkg.price} <span style={{ fontSize: '0.78rem', fontWeight: 500, color: '#68726c' }}>{pkg.period}</span>
              </div>
              <p style={{ fontSize: '0.82rem', color: '#47504b', margin: 0 }}>{pkg.tagline}</p>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.8rem', color: '#111614' }}>
                {(pkg.features || []).map((f, i) => <li key={i}>{f}</li>)}
              </ul>
              {canWrite && (
                <button
                  type="button"
                  className="adm-btn adm-btn-outline adm-btn-sm"
                  onClick={() => setEditingPackage({ ...pkg, featuresText: (pkg.features || []).join('\n') })}
                >
                  <Edit3 size={13} />
                  <span>Edit Package & Pricing</span>
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {editingService && (
        <div className="adm-modal-backdrop" onClick={() => setEditingService(null)}>
          <div className="adm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="adm-modal-header">
              <h3 style={{ margin: 0, color: '#fff' }}>Edit Service & Enquiry Form — {editingService.name}</h3>
              <button type="button" className="adm-btn adm-btn-outline adm-btn-sm" onClick={() => setEditingService(null)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveServiceEdit} className="adm-modal-body">
              <div className="adm-grid-2">
                <div className="adm-field">
                  <label>Service Name *</label>
                  <input className="adm-input" required value={editingService.name} onChange={(e) => setEditingService({ ...editingService, name: e.target.value })} />
                </div>
                <div className="adm-field">
                  <label>Starting Price</label>
                  <input className="adm-input" value={editingService.startingPrice || ''} onChange={(e) => setEditingService({ ...editingService, startingPrice: e.target.value })} />
                </div>
              </div>
              <div className="adm-field">
                <label>Description</label>
                <textarea rows={2} className="adm-textarea" value={editingService.description || ''} onChange={(e) => setEditingService({ ...editingService, description: e.target.value })} />
              </div>

              <div className="adm-card" style={{ background: '#f8f9f8' }}>
                <div className="adm-card-head">
                  <h4 style={{ margin: 0 }}>Custom Form Fields (Overrides/Extends Service Form)</h4>
                  <button type="button" className="adm-btn adm-btn-outline adm-btn-sm" onClick={addCustomFormField}>
                    <Plus size={13} />
                    <span>Add Form Field</span>
                  </button>
                </div>
                <p style={{ fontSize: '0.78rem', color: '#68726c', marginBottom: 10 }}>
                  Leave empty to keep the default built-in specialised form for this service. Existing submissions remain intact.
                </p>
                {(editingService.formFields || []).map((f, idx) => (
                  <div key={f.id || idx} className="adm-card" style={{ padding: 10, marginBottom: 8 }}>
                    <div className="adm-grid-3">
                      <input
                        className="adm-input"
                        placeholder="Field Label"
                        value={f.label}
                        onChange={(e) => {
                          const next = [...editingService.formFields];
                          next[idx] = { ...next[idx], label: e.target.value };
                          setEditingService({ ...editingService, formFields: next });
                        }}
                      />
                      <select
                        className="adm-select"
                        value={f.type}
                        onChange={(e) => {
                          const next = [...editingService.formFields];
                          next[idx] = { ...next[idx], type: e.target.value };
                          setEditingService({ ...editingService, formFields: next });
                        }}
                      >
                        <option value="text">Text</option>
                        <option value="number">Number</option>
                        <option value="date">Date</option>
                        <option value="select">Dropdown Select</option>
                        <option value="textarea">Textarea</option>
                      </select>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <label style={{ fontSize: '0.78rem', display: 'flex', gap: 4, alignItems: 'center' }}>
                          <input
                            type="checkbox"
                            checked={Boolean(f.required)}
                            onChange={(e) => {
                              const next = [...editingService.formFields];
                              next[idx] = { ...next[idx], required: e.target.checked };
                              setEditingService({ ...editingService, formFields: next });
                            }}
                          />
                          Required
                        </label>
                        <button
                          type="button"
                          className="adm-btn adm-btn-danger adm-btn-sm"
                          onClick={() => {
                            const next = editingService.formFields.filter((_, i) => i !== idx);
                            setEditingService({ ...editingService, formFields: next });
                          }}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                    {f.type === 'select' && (
                      <input
                        className="adm-input"
                        style={{ marginTop: 8, width: '100%' }}
                        placeholder="Comma-separated dropdown options (e.g. Monthly, Quarterly)"
                        value={(f.options || []).join(', ')}
                        onChange={(e) => {
                          const next = [...editingService.formFields];
                          next[idx] = {
                            ...next[idx],
                            options: e.target.value.split(',').map((o) => o.trim()).filter(Boolean)
                          };
                          setEditingService({ ...editingService, formFields: next });
                        }}
                      />
                    )}
                  </div>
                ))}
              </div>

              <button type="submit" className="adm-btn adm-btn-primary">Save Service Configuration</button>
            </form>
          </div>
        </div>
      )}

      {editingPackage && (
        <div className="adm-modal-backdrop" onClick={() => setEditingPackage(null)}>
          <div className="adm-modal" style={{ maxWidth: 560 }} onClick={(e) => e.stopPropagation()}>
            <div className="adm-modal-header">
              <h3 style={{ margin: 0, color: '#fff' }}>Edit Package — {editingPackage.name}</h3>
              <button type="button" className="adm-btn adm-btn-outline adm-btn-sm" onClick={() => setEditingPackage(null)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSavePackage} className="adm-modal-body">
              <div className="adm-grid-2">
                <div className="adm-field">
                  <label>Package Name</label>
                  <input className="adm-input" value={editingPackage.name} onChange={(e) => setEditingPackage({ ...editingPackage, name: e.target.value })} />
                </div>
                <div className="adm-field">
                  <label>Starting Price</label>
                  <input className="adm-input" value={editingPackage.price} onChange={(e) => setEditingPackage({ ...editingPackage, price: e.target.value })} />
                </div>
              </div>
              <div className="adm-field">
                <label>Billing Period</label>
                <input className="adm-input" value={editingPackage.period} onChange={(e) => setEditingPackage({ ...editingPackage, period: e.target.value })} />
              </div>
              <div className="adm-field">
                <label>Tagline</label>
                <input className="adm-input" value={editingPackage.tagline} onChange={(e) => setEditingPackage({ ...editingPackage, tagline: e.target.value })} />
              </div>
              <div className="adm-field">
                <label>Included Features (one per line)</label>
                <textarea rows={5} className="adm-textarea" value={editingPackage.featuresText} onChange={(e) => setEditingPackage({ ...editingPackage, featuresText: e.target.value })} />
              </div>
              <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: '0.84rem' }}>
                <input type="checkbox" checked={editingPackage.isActive !== false} onChange={(e) => setEditingPackage({ ...editingPackage, isActive: e.target.checked })} />
                Active on public website
              </label>
              <button type="submit" className="adm-btn adm-btn-primary">Save Package</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
