'use client'

export interface StoredPermissions {
  allow: string[]
  deny: string[]
  effective?: string[]
}

export const ROLE_DEFAULT_PERMISSIONS: Record<string, string[]> = {
  '0': ['*'],
  '1': ['*'],
  '6': [
    'employees.view',
    'employees.create',
    'employees.edit',
    'employees.export',
    'breaks.view_all',
    'visitors.view_all'
  ],
  '2': ['employees.view', 'breaks.view_all', 'leaves.view_all'],
  '3': ['employees.view'],
  '4': ['employees.view'],
  '5': ['employees.view']
}

const matchesWildcard = (pattern: string, key: string): boolean => {
  if (pattern === '*' || pattern === key) return true
  if (pattern.startsWith('*.')) return key.endsWith(pattern.slice(1))
  if (pattern.endsWith('.*')) return key.startsWith(pattern.slice(0, -1))

  return false
}

export const getStoredUser = (): any => {
  if (typeof window === 'undefined') return {}

  try {
    return JSON.parse(localStorage.getItem('user') || '{}')
  } catch {
    return {}
  }
}

export const hasExplicitDeny = (permissionKey: string, user?: any): boolean => {
  const u = user || getStoredUser()
  const deny: string[] = Array.isArray(u?.permissions?.deny) ? u.permissions.deny : []

  return deny.some(pattern => matchesWildcard(pattern, permissionKey))
}

export const hasExplicitAllow = (permissionKey: string, user?: any): boolean => {
  const u = user || getStoredUser()
  const allow: string[] = Array.isArray(u?.permissions?.allow) ? u.permissions.allow : []

  return allow.some(pattern => matchesWildcard(pattern, permissionKey))
}

export const canDo = (permissionKey: string, user?: any): boolean => {
  const u = user || getStoredUser()
  const role = String(u?.role ?? u?.role_priority ?? '')

  if (hasExplicitDeny(permissionKey, u)) return false
  if (hasExplicitAllow(permissionKey, u)) return true

  return (ROLE_DEFAULT_PERMISSIONS[role] || []).some(pattern => matchesWildcard(pattern, permissionKey))
}

let lastSyncPromise: Promise<StoredPermissions | null> | null = null
let lastSyncUserId = ''
let lastSyncAt = 0

export const syncMyPermissions = async (force = false): Promise<StoredPermissions | null> => {
  if (typeof window === 'undefined') return null

  const token = localStorage.getItem('token')
  const user = getStoredUser()
  const userId = String(user?.id || user?._id || '').trim()

  if (!token || !userId) return null

  const now = Date.now()

  if (!force && lastSyncUserId === userId && now - lastSyncAt < 20_000 && user?.permissions) {
    return user.permissions
  }

  if (lastSyncPromise && lastSyncUserId === userId) return lastSyncPromise

  lastSyncUserId = userId
  lastSyncPromise = fetch(`${process.env.NEXT_PUBLIC_APP_URL}/employees/${userId}/permissions`, {
    headers: { Authorization: `Bearer ${token} ${user?.company_id || ''}` }
  })
    .then(async res => {
      if (!res.ok) return null
      const data = await res.json()
      const nextPerms: StoredPermissions = {
        allow: Array.isArray(data?.allow) ? data.allow : [],
        deny: Array.isArray(data?.deny) ? data.deny : [],
        effective: Array.isArray(data?.effective) ? data.effective : []
      }

      const currentUser = getStoredUser()

      currentUser.permissions = nextPerms
      if (data?.role_priority !== undefined) currentUser.role = String(data.role_priority)
      localStorage.setItem('user', JSON.stringify(currentUser))
      lastSyncAt = Date.now()

      return nextPerms
    })
    .catch(() => null)
    .finally(() => {
      lastSyncPromise = null
    })

  return lastSyncPromise
}

