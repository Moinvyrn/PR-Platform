import {
  LayoutDashboard,
  ShoppingBag,
  FileText,
  Users,
  CreditCard,
  Settings,
  Shield,
  Tag,
  Globe,
  Newspaper,
  MessageSquare,
  type LucideIcon,
} from 'lucide-react'
import { type Permission, type StaffPermission } from '@/lib/auth/policy'

// ---------------------------------------------------------------------------
// Navigation policy — single source of truth (blueprint Section 8.2)
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Icon registry
//
// Nav items travel from server layouts into the client `AppShell`, and React
// cannot serialize component references across that boundary. Items therefore
// carry an icon *name*; the client resolves it through this map.
// ---------------------------------------------------------------------------

export const NAV_ICONS = {
  dashboard: LayoutDashboard,
  orders: ShoppingBag,
  packages: FileText,
  auditLog: FileText,
  customers: Users,
  profile: Users,
  payments: CreditCard,
  settings: Settings,
  staff: Shield,
  discounts: Tag,
  mediaPlatforms: Globe,
  blog: Newspaper,
  messages: MessageSquare,
} as const satisfies Record<string, LucideIcon>

export type NavIconName = keyof typeof NAV_ICONS

export type NavItem = {
  href: string
  label: string
  icon: NavIconName
  permission: Permission
  section: 'customer' | 'admin' | 'editor'
  badge?: number
  exact?: boolean
  /**
   * Whether the destination page actually exists. Items marked `false` are
   * planned but unbuilt, and are filtered out of the rendered navigation so the
   * sidebar never links to a 404. Flip to `true` as each page ships.
   */
  ready?: boolean
}

// ---------------------------------------------------------------------------
// Customer navigation
// ---------------------------------------------------------------------------

export const CUSTOMER_NAV: readonly NavItem[] = [
  {
    href: '/dashboard',
    label: 'Dashboard',
    icon: 'dashboard',
    permission: 'order.read',
    section: 'customer',
    exact: true,
    ready: true,
  },
  {
    href: '/dashboard/orders',
    label: 'My Orders',
    icon: 'orders',
    permission: 'order.read',
    section: 'customer',
    ready: true,
  },
  {
    href: '/dashboard/messages',
    label: 'Messages',
    icon: 'messages',
    permission: 'order.read',
    section: 'customer',
    ready: true,
  },
  {
    href: '/dashboard/profile',
    label: 'Profile',
    icon: 'profile',
    permission: 'order.read',
    section: 'customer',
    ready: true,
  },
]

// ---------------------------------------------------------------------------
// Admin navigation
// ---------------------------------------------------------------------------

export const ADMIN_NAV: readonly NavItem[] = [
  {
    href: '/admin/dashboard',
    label: 'Dashboard',
    icon: 'dashboard',
    permission: 'order.manage',
    section: 'admin',
    exact: true,
    ready: true,
  },
  {
    href: '/admin/orders',
    label: 'Orders',
    icon: 'orders',
    permission: 'order.manage',
    section: 'admin',
    ready: true,
  },
  {
    href: '/admin/packages',
    label: 'Packages',
    icon: 'packages',
    permission: 'package.manage',
    section: 'admin',
    ready: true,
  },
  {
    href: '/admin/media-platforms',
    label: 'Media Platforms',
    icon: 'mediaPlatforms',
    permission: 'media_platform.manage',
    section: 'admin',
    ready: true,
  },
  {
    href: '/admin/customers',
    label: 'Customers',
    icon: 'customers',
    permission: 'customer.manage',
    section: 'admin',
    ready: false,
  },
  {
    href: '/admin/staff',
    label: 'Staff',
    icon: 'staff',
    permission: 'staff.manage',
    section: 'admin',
    ready: true,
  },
  {
    href: '/admin/discounts',
    label: 'Discounts',
    icon: 'discounts',
    permission: 'discount.manage',
    section: 'admin',
    ready: false,
  },
  {
    href: '/admin/payments',
    label: 'Payments',
    icon: 'payments',
    permission: 'payment.manage',
    section: 'admin',
    ready: false,
  },
  {
    href: '/admin/audit-log',
    label: 'Audit Log',
    icon: 'auditLog',
    permission: 'audit.read',
    section: 'admin',
    ready: false,
  },
  {
    href: '/admin/blog',
    label: 'Blog',
    icon: 'blog',
    permission: 'blog.manage',
    section: 'admin',
    ready: true,
  },
  {
    href: '/admin/support',
    label: 'Support',
    icon: 'messages',
    permission: 'support.manage',
    section: 'admin',
    ready: true,
  },
  {
    href: '/admin/settings',
    label: 'Settings',
    icon: 'settings',
    permission: 'settings.manage',
    section: 'admin',
    ready: true,
  },
]

// ---------------------------------------------------------------------------
// Editor/Staff navigation
// ---------------------------------------------------------------------------

export const EDITOR_NAV: readonly NavItem[] = [
  {
    href: '/staff/orders',
    label: 'My Assignments',
    icon: 'orders',
    permission: 'order.read',
    section: 'editor',
    exact: true,
    ready: true,
  },
]

// ---------------------------------------------------------------------------
// Building the visible navigation
// ---------------------------------------------------------------------------

/** Full nav for a role, ignoring both permissions and build state. */
export function getAllNavForRole(role: string): readonly NavItem[] {
  switch (role) {
    case 'super_admin':
      return ADMIN_NAV
    case 'editor':
      return EDITOR_NAV
    case 'customer':
      return CUSTOMER_NAV
    default:
      return CUSTOMER_NAV
  }
}

/** Drop planned-but-unbuilt destinations so navigation never links to a 404. */
export function readyItems(items: readonly NavItem[]): readonly NavItem[] {
  return items.filter((item) => item.ready !== false)
}

/**
 * Navigation for an actor, filtered by what they can actually reach.
 *
 * Staff see their own assignment queue plus every admin destination their
 * permissions allow — so granting an editor `manage_packages` makes the
 * Packages link appear, rather than granting silent access with no way in.
 *
 * This is presentation only. Each page re-checks the same permission on the
 * server, so hiding a link is a convenience, never the security boundary.
 */
export function getNavForActor(
  actor: { role: string; grants: readonly StaffPermission[] },
  can: (permission: Permission) => boolean
): readonly NavItem[] {
  const isStaff = actor.role === 'super_admin' || actor.role === 'editor'

  if (!isStaff) return readyItems(getAllNavForRole(actor.role))

  // Editors keep their assignment queue at the top, then whatever else they
  // have been granted. Admins hold every permission, so they see it all.
  const base = actor.role === 'editor' ? EDITOR_NAV : []

  const permitted = ADMIN_NAV.filter((item) => can(item.permission))

  return readyItems([...base, ...permitted])
}

/**
 * Role-only navigation.
 *
 * Retained for callers without an actor to hand. Prefer `getNavForActor`, which
 * also honours individual grants.
 */
export function getNavForRole(role: string): readonly NavItem[] {
  return readyItems(getAllNavForRole(role))
}
