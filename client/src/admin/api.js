let onUnauthorizedHandler = null;

export function setOnUnauthorized(handler) {
  onUnauthorizedHandler = handler;
}

export async function adminFetch(path, options = {}) {
  const isFormData = options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers || {})
  };

  const res = await fetch(path, {
    ...options,
    credentials: 'include',
    headers
  });

  if (res.status === 401 && onUnauthorizedHandler && !path.includes('/auth/login')) {
    onUnauthorizedHandler();
  }

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    if (!res.ok) throw new Error(`Request failed (${res.status})`);
    return res;
  }

  const data = await res.json();
  if (!res.ok || data.success === false) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export function formatDateTime(val) {
  if (!val) return '—';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function formatDate(val) {
  if (!val) return '—';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

export function getStatusBadgeClass(status) {
  switch (status) {
    case 'New Request':
    case 'New':
      return 'adm-badge adm-badge-blue';
    case 'Under Review':
    case 'Contacted':
    case 'Quotation Shared':
      return 'adm-badge adm-badge-purple';
    case 'Awaiting Customer Response':
    case 'Awaiting Documents':
    case 'Pending Verification':
      return 'adm-badge adm-badge-amber';
    case 'Approved':
    case 'In Progress':
      return 'adm-badge adm-badge-forest';
    case 'Completed':
      return 'adm-badge adm-badge-green';
    case 'Rejected':
    case 'Cancelled':
      return 'adm-badge adm-badge-red';
    default:
      return 'adm-badge adm-badge-gray';
  }
}

export function getPriorityBadgeClass(priority) {
  switch (priority) {
    case 'Urgent':
      return 'adm-badge adm-badge-red';
    case 'High':
      return 'adm-badge adm-badge-amber';
    case 'Low':
      return 'adm-badge adm-badge-gray';
    default:
      return 'adm-badge adm-badge-blue';
  }
}
