import React, { useState, useEffect, useCallback } from 'react';
import { Calendar as CalIcon, List, Plus, Check, Trash2, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { adminFetch, formatDateTime, getPriorityBadgeClass } from './api';

export default function TasksCalendar({ permissions = [], admins = [] }) {
  const [tasks, setTasks] = useState([]);
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'calendar'
  const [statusFilter, setStatusFilter] = useState('all');
  const [assigneeFilter, setAssigneeFilter] = useState('all');
  const [calendarDate, setCalendarDate] = useState(() => new Date());
  const [formOpen, setFormOpen] = useState(false);
  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    type: 'Follow-up',
    priority: 'Medium',
    dueDate: '',
    reminderAt: '',
    assignedToId: '',
    requestId: ''
  });
  const [err, setErr] = useState('');

  const canWrite = permissions.includes('tasks:write');

  const loadTasks = useCallback(async () => {
    setErr('');
    try {
      const qs = new URLSearchParams({ status: statusFilter, assignedTo: assigneeFilter });
      const data = await adminFetch(`/api/admin/tasks?${qs.toString()}`);
      setTasks(data.tasks || []);
    } catch (e) {
      setErr(e.message);
    }
  }, [statusFilter, assigneeFilter]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      await adminFetch('/api/admin/tasks', {
        method: 'POST',
        body: JSON.stringify(newTask)
      });
      setFormOpen(false);
      setNewTask({
        title: '',
        description: '',
        type: 'Follow-up',
        priority: 'Medium',
        dueDate: '',
        reminderAt: '',
        assignedToId: '',
        requestId: ''
      });
      loadTasks();
    } catch (e2) {
      setErr(e2.message);
    }
  };

  const handleStatusChange = async (taskId, status) => {
    try {
      await adminFetch(`/api/admin/tasks/${taskId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      });
      loadTasks();
    } catch (e) {
      setErr(e.message);
    }
  };

  const handleDelete = async (taskId) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await adminFetch(`/api/admin/tasks/${taskId}`, { method: 'DELETE' });
      loadTasks();
    } catch (e) {
      setErr(e.message);
    }
  };

  const now = new Date();
  const overdueTasks = tasks.filter(
    (t) => t.status !== 'Completed' && t.status !== 'Cancelled' && new Date(t.dueDate) < now
  );

  // Calendar calculation
  const year = calendarDate.getFullYear();
  const month = calendarDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="adm-card">
        <div className="adm-toolbar">
          <div className="adm-filters-row">
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className={`adm-btn adm-btn-sm ${viewMode === 'list' ? 'adm-btn-primary' : 'adm-btn-outline'}`}
                onClick={() => setViewMode('list')}
              >
                <List size={14} />
                <span>Task List</span>
              </button>
              <button
                type="button"
                className={`adm-btn adm-btn-sm ${viewMode === 'calendar' ? 'adm-btn-primary' : 'adm-btn-outline'}`}
                onClick={() => setViewMode('calendar')}
              >
                <CalIcon size={14} />
                <span>Calendar Schedule</span>
              </button>
            </div>

            <select className="adm-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All Statuses</option>
              {['Pending', 'In Progress', 'Completed', 'Cancelled'].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>

            <select className="adm-select" value={assigneeFilter} onChange={(e) => setAssigneeFilter(e.target.value)}>
              <option value="all">All Assignees</option>
              <option value="mine">My Tasks</option>
              {admins.map((a) => <option key={a.adminId} value={a.adminId}>{a.name}</option>)}
            </select>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="adm-btn adm-btn-outline adm-btn-sm" onClick={loadTasks}>
              <RefreshCw size={14} />
            </button>
            {canWrite && (
              <button type="button" className="adm-btn adm-btn-primary adm-btn-sm" onClick={() => setFormOpen(!formOpen)}>
                <Plus size={14} />
                <span>New Task / Follow-up</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {overdueTasks.length > 0 && (
        <div className="adm-alert adm-alert-err">
          <strong>{overdueTasks.length} overdue task(s) / follow-up(s)</strong> require immediate attention.
        </div>
      )}

      {err && <div className="adm-alert adm-alert-err">{err}</div>}

      {formOpen && canWrite && (
        <form onSubmit={handleCreate} className="adm-card">
          <h3 className="adm-card-title" style={{ marginBottom: 12 }}>Schedule Task or Customer Follow-up</h3>
          <div className="adm-grid-3">
            <div className="adm-field">
              <label>Task Title *</label>
              <input className="adm-input" required value={newTask.title} onChange={(e) => setNewTask({ ...newTask, title: e.target.value })} />
            </div>
            <div className="adm-field">
              <label>Activity Type</label>
              <select className="adm-select" value={newTask.type} onChange={(e) => setNewTask({ ...newTask, type: e.target.value })}>
                {['Follow-up', 'Deadline', 'Document Collection', 'Filing', 'Review', 'Call', 'Internal Task'].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </div>
            <div className="adm-field">
              <label>Priority</label>
              <select className="adm-select" value={newTask.priority} onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })}>
                {['Low', 'Medium', 'High', 'Urgent'].map((p) => <option key={p}>{p}</option>)}
              </select>
            </div>
            <div className="adm-field">
              <label>Due Date & Time *</label>
              <input type="datetime-local" className="adm-input" required value={newTask.dueDate} onChange={(e) => setNewTask({ ...newTask, dueDate: e.target.value })} />
            </div>
            <div className="adm-field">
              <label>Reminder Time (Optional)</label>
              <input type="datetime-local" className="adm-input" value={newTask.reminderAt} onChange={(e) => setNewTask({ ...newTask, reminderAt: e.target.value })} />
            </div>
            <div className="adm-field">
              <label>Assign To</label>
              <select className="adm-select" value={newTask.assignedToId} onChange={(e) => setNewTask({ ...newTask, assignedToId: e.target.value })}>
                <option value="">Unassigned</option>
                {admins.filter((a) => a.isActive).map((a) => (
                  <option key={a.adminId} value={a.adminId}>{a.name}</option>
                ))}
              </select>
            </div>
            <div className="adm-field">
              <label>Linked Request Ref ID (Optional)</label>
              <input className="adm-input" placeholder="FNV-..." value={newTask.requestId} onChange={(e) => setNewTask({ ...newTask, requestId: e.target.value })} />
            </div>
            <div className="adm-field" style={{ gridColumn: 'span 2' }}>
              <label>Notes / Description</label>
              <input className="adm-input" value={newTask.description} onChange={(e) => setNewTask({ ...newTask, description: e.target.value })} />
            </div>
          </div>
          <button type="submit" className="adm-btn adm-btn-primary">Create Task</button>
        </form>
      )}

      {viewMode === 'list' ? (
        <div className="adm-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="adm-table-wrap" style={{ border: 'none' }}>
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Task & Linked Context</th>
                  <th>Type</th>
                  <th>Priority</th>
                  <th>Due Date</th>
                  <th>Assigned To</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {tasks.length === 0 ? (
                  <tr><td colSpan={7}>No tasks or follow-ups scheduled.</td></tr>
                ) : (
                  tasks.map((t) => {
                    const isOverdue = t.status !== 'Completed' && t.status !== 'Cancelled' && new Date(t.dueDate) < now;
                    return (
                      <tr key={t.taskId} style={isOverdue ? { background: '#fef2f2' } : undefined}>
                        <td>
                          <strong>{t.title}</strong>
                          {t.description && <div style={{ fontSize: '0.75rem', color: '#47504b' }}>{t.description}</div>}
                          {(t.requestRef || t.customerName) && (
                            <div style={{ fontSize: '0.73rem', color: '#123d2b' }}>
                              {t.requestRef} {t.customerName ? `• ${t.customerName}` : ''}
                            </div>
                          )}
                        </td>
                        <td>{t.type}</td>
                        <td><span className={getPriorityBadgeClass(t.priority)}>{t.priority}</span></td>
                        <td>
                          <div>{formatDateTime(t.dueDate)}</div>
                          {isOverdue && <span className="adm-badge adm-badge-red">Overdue</span>}
                        </td>
                        <td>{t.assignedToName}</td>
                        <td>
                          {canWrite ? (
                            <select className="adm-select" value={t.status} onChange={(e) => handleStatusChange(t.taskId, e.target.value)}>
                              {['Pending', 'In Progress', 'Completed', 'Cancelled'].map((s) => <option key={s}>{s}</option>)}
                            </select>
                          ) : (
                            <span className="adm-badge adm-badge-gray">{t.status}</span>
                          )}
                        </td>
                        <td>
                          {canWrite && (
                            <div style={{ display: 'flex', gap: 6 }}>
                              {t.status !== 'Completed' && (
                                <button
                                  type="button"
                                  className="adm-btn adm-btn-primary adm-btn-sm"
                                  onClick={() => handleStatusChange(t.taskId, 'Completed')}
                                  title="Mark completed"
                                >
                                  <Check size={13} />
                                </button>
                              )}
                              <button
                                type="button"
                                className="adm-btn adm-btn-danger adm-btn-sm"
                                onClick={() => handleDelete(t.taskId)}
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="adm-card">
          <div className="adm-card-head">
            <h3 className="adm-card-title">
              {calendarDate.toLocaleString('en-IN', { month: 'long', year: 'numeric' })}
            </h3>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="adm-btn adm-btn-outline adm-btn-sm"
                onClick={() => setCalendarDate(new Date(year, month - 1, 1))}
              >
                <ChevronLeft size={14} />
              </button>
              <button
                type="button"
                className="adm-btn adm-btn-outline adm-btn-sm"
                onClick={() => setCalendarDate(new Date())}
              >
                Today
              </button>
              <button
                type="button"
                className="adm-btn adm-btn-outline adm-btn-sm"
                onClick={() => setCalendarDate(new Date(year, month + 1, 1))}
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
          <div className="adm-calendar-grid">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="adm-calendar-head">{d}</div>
            ))}
            {cells.map((dayObj, idx) => {
              if (!dayObj) return <div key={`empty-${idx}`} className="adm-calendar-cell muted" />;
              const dayTasks = tasks.filter((t) => {
                const td = new Date(t.dueDate);
                return td.getFullYear() === dayObj.getFullYear() && td.getMonth() === dayObj.getMonth() && td.getDate() === dayObj.getDate();
              });
              const isToday =
                dayObj.getFullYear() === now.getFullYear() &&
                dayObj.getMonth() === now.getMonth() &&
                dayObj.getDate() === now.getDate();

              return (
                <div key={dayObj.toISOString()} className={`adm-calendar-cell ${isToday ? 'today' : ''}`}>
                  <div className="adm-calendar-day">{dayObj.getDate()}</div>
                  {dayTasks.map((t) => {
                    const ov = t.status !== 'Completed' && new Date(t.dueDate) < now;
                    return (
                      <div key={t.taskId} className={`adm-calendar-event ${ov ? 'overdue' : ''}`} title={`${t.title} (${t.status})`}>
                        {t.status === 'Completed' ? '✓ ' : ''}{t.title}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
