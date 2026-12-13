export const ADMIN_ROLES = {
  SUPER_ADMIN: 'super_admin',
  OPERATIONS_MANAGER: 'operations_manager',
  SERVICE_EXECUTIVE: 'service_executive',
  REPORTING_ADMIN: 'reporting_admin'
};

export const ROLE_LABELS = {
  [ADMIN_ROLES.SUPER_ADMIN]: 'Super Admin',
  [ADMIN_ROLES.OPERATIONS_MANAGER]: 'Operations Manager',
  [ADMIN_ROLES.SERVICE_EXECUTIVE]: 'Service Executive',
  [ADMIN_ROLES.REPORTING_ADMIN]: 'Reporting Administrator (Read-Only)'
};

export const ALL_PERMISSIONS = [
  'dashboard:read',
  'requests:read',
  'requests:create',
  'requests:update',
  'requests:assign',
  'requests:archive',
  'requests:delete',
  'requests:notes',
  'customers:read',
  'customers:write',
  'documents:read',
  'documents:upload',
  'documents:verify',
  'documents:delete',
  'services:read',
  'services:write',
  'tasks:read',
  'tasks:write',
  'notifications:read',
  'notifications:write',
  'reports:read',
  'reports:export',
  'audit:read',
  'settings:read',
  'settings:write',
  'admins:read',
  'admins:write',
  'communications:send'
];

export const ROLE_PERMISSIONS = {
  [ADMIN_ROLES.SUPER_ADMIN]: [...ALL_PERMISSIONS],
  [ADMIN_ROLES.OPERATIONS_MANAGER]: [
    'dashboard:read',
    'requests:read',
    'requests:create',
    'requests:update',
    'requests:assign',
    'requests:archive',
    'requests:notes',
    'customers:read',
    'customers:write',
    'documents:read',
    'documents:upload',
    'documents:verify',
    'services:read',
    'services:write',
    'tasks:read',
    'tasks:write',
    'notifications:read',
    'notifications:write',
    'reports:read',
    'reports:export',
    'audit:read',
    'settings:read',
    'admins:read',
    'communications:send'
  ],
  [ADMIN_ROLES.SERVICE_EXECUTIVE]: [
    'dashboard:read',
    'requests:read',
    'requests:update',
    'requests:notes',
    'customers:read',
    'customers:write',
    'documents:read',
    'documents:upload',
    'documents:verify',
    'services:read',
    'tasks:read',
    'tasks:write',
    'notifications:read',
    'notifications:write',
    'communications:send'
  ],
  [ADMIN_ROLES.REPORTING_ADMIN]: [
    'dashboard:read',
    'requests:read',
    'customers:read',
    'services:read',
    'tasks:read',
    'notifications:read',
    'reports:read',
    'reports:export',
    'audit:read'
  ]
};

export function getEffectivePermissions(role, customPermissions = null) {
  const base = ROLE_PERMISSIONS[role] || [];
  if (!Array.isArray(customPermissions) || customPermissions.length === 0) {
    return base;
  }
  const merged = new Set([...base, ...customPermissions.filter((p) => ALL_PERMISSIONS.includes(p))]);
  return Array.from(merged);
}

export function hasPermission(userPermissions, requiredPermission) {
  if (!Array.isArray(userPermissions)) return false;
  return userPermissions.includes(requiredPermission);
}
