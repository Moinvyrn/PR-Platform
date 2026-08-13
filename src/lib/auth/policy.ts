/**
 * Auth Policy — Typed permissions and role mappings
 * 
 * Following blueprint Section 7.4: typed policy contracts.
 * Maps architecture spec Section 3 roles to Section 8 permissions.
 */

// ---------------------------------------------------------------------------
// Roles
// ---------------------------------------------------------------------------

export const ROLES = ['customer', 'super_admin', 'editor', 'media_partner'] as const
export type Role = (typeof ROLES)[number]

/** Roles that may hold individual `staff_permissions` grants. */
export const STAFF_ROLES: readonly Role[] = ['super_admin', 'editor']

// ---------------------------------------------------------------------------
// Permissions
// ---------------------------------------------------------------------------

export const PERMISSIONS = [
  // Orders
  'order.read',
  'order.create',
  'order.update',
  'order.manage',       // full order lifecycle management
  // Packages
  'package.read',
  'package.manage',     // CRUD packages
  // Payments
  'payment.read',
  'payment.manage',     // verify bank transfers, process refunds
  // Customers
  'customer.read',
  'customer.manage',
  // Staff
  'staff.read',
  'staff.manage',
  // Discounts
  'discount.manage',
  // Audit
  'audit.read',
  // Settings
  'settings.manage',
  // Blog
  'blog.read',
  'blog.manage',
  // Media platforms
  'media_platform.manage',
  // Support
  'support.manage',
] as const

export type Permission = (typeof PERMISSIONS)[number]

// ---------------------------------------------------------------------------
// Role → Permission mapping
// Super Admin has ALL permissions implicitly (architecture spec Section 8)
// ---------------------------------------------------------------------------

export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  super_admin: [...PERMISSIONS],
  editor: [
    'order.read',
    'order.update',
    'blog.read',
  ],
  customer: [
    'order.read',
    'order.create',
    'package.read',
    'blog.read',
  ],
  media_partner: [
    'package.read',
  ],
}

// ---------------------------------------------------------------------------
// Permission checking
// ---------------------------------------------------------------------------

/**
 * Check if a role has a specific permission.
 */
export function hasPermission(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission)
}

/**
 * Check if a role has ALL of the specified permissions.
 */
export function hasAllPermissions(role: Role, permissions: Permission[]): boolean {
  return permissions.every((p) => hasPermission(role, p))
}

/**
 * Check if a role has ANY of the specified permissions.
 */
export function hasAnyPermission(role: Role, permissions: Permission[]): boolean {
  return permissions.some((p) => hasPermission(role, p))
}

// ---------------------------------------------------------------------------
// Staff permission mapping (for granular editor/staff access)
// Maps architecture spec Section 4.1 staff_permissions to our Permission type
// ---------------------------------------------------------------------------

export const STAFF_PERMISSIONS = [
  'view_orders',
  'manage_orders',
  'manage_payments',
  'manage_packages',
  'manage_customers',
  'manage_staff',
  'manage_discounts',
  'view_audit_log',
  'manage_settings',
  'manage_media_platforms',
] as const

export type StaffPermission = (typeof STAFF_PERMISSIONS)[number]

export const STAFF_PERMISSION_MAP: Record<StaffPermission, Permission[]> = {
  view_orders: ['order.read'],
  manage_orders: ['order.read', 'order.update', 'order.manage'],
  manage_payments: ['payment.read', 'payment.manage'],
  manage_packages: ['package.read', 'package.manage'],
  manage_customers: ['customer.read', 'customer.manage'],
  manage_staff: ['staff.read', 'staff.manage'],
  manage_discounts: ['discount.manage'],
  view_audit_log: ['audit.read'],
  manage_settings: ['settings.manage'],
  manage_media_platforms: ['media_platform.manage'],
}

/** Labels and descriptions for the staff management UI. */
export const STAFF_PERMISSION_LABELS: Record<
  StaffPermission,
  { label: string; description: string }
> = {
  view_orders: {
    label: 'View orders',
    description: 'See the full order queue, not just assigned work.',
  },
  manage_orders: {
    label: 'Manage orders',
    description: 'Assign staff, move orders through distribution, and complete them.',
  },
  manage_payments: {
    label: 'Manage payments',
    description: 'Confirm bank transfers and process refunds.',
  },
  manage_packages: {
    label: 'Manage packages',
    description: 'Create, edit, and archive packages and their outlets.',
  },
  manage_customers: {
    label: 'Manage customers',
    description: 'View and edit customer accounts.',
  },
  manage_staff: {
    label: 'Manage staff',
    description: 'Promote, demote, and grant permissions to other staff.',
  },
  manage_discounts: {
    label: 'Manage discounts',
    description: 'Create and revoke discount codes.',
  },
  view_audit_log: {
    label: 'View audit log',
    description: 'Read the record of every staff action.',
  },
  manage_settings: {
    label: 'Manage settings',
    description: 'Change platform-wide configuration.',
  },
  manage_media_platforms: {
    label: 'Manage media platforms',
    description: 'Add, edit, and activate/deactivate media outlets.',
  },
}

/** Expand granted staff permissions into the fine-grained permission set. */
export function permissionsFromGrants(
  grants: readonly StaffPermission[]
): Permission[] {
  const out = new Set<Permission>()
  for (const grant of grants) {
    for (const permission of STAFF_PERMISSION_MAP[grant] ?? []) out.add(permission)
  }
  return [...out]
}

/**
 * Authoritative permission check for an actor (architecture spec Section 8).
 *
 * Super admins hold everything implicitly. Everyone else gets their role's
 * baseline — which for an editor covers working their assigned orders — plus
 * whatever has been granted to them individually in `staff_permissions`.
 *
 * Grants only ever add. A missing grant can never widen access, and no grant
 * can shrink the role baseline, so this stays safe as new grants are added.
 */
export function actorHasPermission(
  role: Role,
  grants: readonly StaffPermission[],
  permission: Permission
): boolean {
  if (role === 'super_admin') return true
  if (hasPermission(role, permission)) return true

  // Grants only mean anything for staff. A `staff_permissions` row left behind
  // on a customer — by a script, a race, or a partially-applied demotion — must
  // never widen their access.
  if (!STAFF_ROLES.includes(role)) return false

  return permissionsFromGrants(grants).includes(permission)
}

// ---------------------------------------------------------------------------
// Route → Home path for role-based redirect
// ---------------------------------------------------------------------------

export function homePathForRole(role: Role): string {
  switch (role) {
    case 'super_admin':
      return '/admin/dashboard'
    case 'editor':
      return '/staff/orders'
    case 'customer':
      return '/dashboard'
    case 'media_partner':
      return '/dashboard'
    default:
      return '/'
  }
}

// ---------------------------------------------------------------------------
// Access scope types (blueprint Section 7.6)
// ---------------------------------------------------------------------------

export type AccessScope =
  | { kind: 'all' }
  | { kind: 'own'; actorId: string }
  | { kind: 'assigned'; actorId: string }

/**
 * Resolve the record access scope for a role and permission.
 */
export function resolveScope(
  role: Role,
  actorId: string,
  _permission: Permission
): AccessScope {
  switch (role) {
    case 'super_admin':
      return { kind: 'all' }
    case 'editor':
      // Editors can only see orders assigned to them (architecture spec Section 8)
      return { kind: 'assigned', actorId }
    case 'customer':
      return { kind: 'own', actorId }
    case 'media_partner':
      return { kind: 'own', actorId }
    default:
      return { kind: 'own', actorId }
  }
}
