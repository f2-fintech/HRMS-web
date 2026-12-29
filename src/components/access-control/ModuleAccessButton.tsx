'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'

import {
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
  alpha,
  useTheme
} from '@mui/material'
import ManageAccountsIcon from '@mui/icons-material/ManageAccounts'
import SearchIcon from '@mui/icons-material/Search'
import CloseIcon from '@mui/icons-material/Close'
import SaveIcon from '@mui/icons-material/Save'
import OpenInNewIcon from '@mui/icons-material/OpenInNew'
import { toast } from 'react-toastify'

import { getStoredUser, syncMyPermissions } from '@/utility/permissions'

interface PermissionItem {
  key: string
  label: string
  group: string
  description: string
}

interface OverviewRow {
  _id: string
  name: string
  email: string
  image: string
  code: string
  designation: string
  role_priority: string
  roleLabel: string
  allow: string[]
  deny: string[]
}

interface ModuleAccessButtonProps {
  title: string
  permissionKeys: string[]
  label?: string
  buttonVariant?: 'outlined' | 'contained'
  sx?: any
}

const matchesWildcard = (pattern: string, key: string): boolean => {
  if (pattern === '*' || pattern === key) return true
  if (pattern.startsWith('*.')) return key.endsWith(pattern.slice(1))
  if (pattern.endsWith('.*')) return key.startsWith(pattern.slice(0, -1))

  return false
}

export default function ModuleAccessButton({
  title,
  permissionKeys,
  label = 'Access',
  buttonVariant = 'outlined',
  sx
}: ModuleAccessButtonProps) {
  const theme = useTheme()
  const isDark = theme.palette.mode === 'dark'

  const [isAdmin, setIsAdmin] = useState(false)
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [savingId, setSavingId] = useState<string | null>(null)

  const [catalog, setCatalog] = useState<PermissionItem[]>([])
  const [roleDefaults, setRoleDefaults] = useState<Record<string, string[]>>({})
  const [rows, setRows] = useState<OverviewRow[]>([])
  const [search, setSearch] = useState('')
  const [showCustomOnly, setShowCustomOnly] = useState(false)
  const [drafts, setDrafts] = useState<Record<string, { allow: string[]; deny: string[] }>>({})

  useEffect(() => {
    const user = getStoredUser()
    const role = String(user?.role ?? user?.role_priority ?? '')

    setIsAdmin(['0', '1'].includes(role))
  }, [])

  const getHeaders = useCallback(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
    const user = getStoredUser()

    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token} ${user?.company_id || ''}` } : {})
    }
  }, [])

  const loadAccess = useCallback(async () => {
    setLoading(true)
    try {
      const base = process.env.NEXT_PUBLIC_APP_URL
      const headers = getHeaders()

      const [catRes, ovRes] = await Promise.all([
        fetch(`${base}/employees/access-control/catalog`, { headers }),
        fetch(`${base}/employees/access-control/overview`, { headers })
      ])

      if (!catRes.ok || !ovRes.ok) {
        const err = await ovRes.json().catch(() => ({}))

        throw new Error(err?.message || 'Failed to load access settings.')
      }

      const catData = await catRes.json()
      const ovData = await ovRes.json()

      setCatalog(catData.catalog || [])
      setRoleDefaults(catData.roleDefaults || {})
      setRows(ovData.employees || [])
      setDrafts({})
    } catch (err: any) {
      toast.error(err?.message || 'Could not load access list.')
    } finally {
      setLoading(false)
    }
  }, [getHeaders])

  const modulePermissions = useMemo(() => {
    const map = new Map(catalog.map(item => [item.key, item]))

    return permissionKeys.map(key => map.get(key) || { key, label: key, group: title, description: '' })
  }, [catalog, permissionKeys, title])

  const getOverrides = (row: OverviewRow) => drafts[row._id] || { allow: row.allow, deny: row.deny }

  const hasModuleCustom = useCallback(
    (row: OverviewRow) => {
      const { allow, deny } = drafts[row._id] || { allow: row.allow, deny: row.deny }

      return permissionKeys.some(
        k => allow.includes(k) || deny.includes(k) || (k.endsWith('.delete') && deny.includes('*.delete'))
      )
    },
    [drafts, permissionKeys]
  )

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase()

    return rows.filter(row => {
      if (showCustomOnly && !hasModuleCustom(row)) return false
      if (!q) return true

      return (
        row.name.toLowerCase().includes(q) ||
        row.email.toLowerCase().includes(q) ||
        row.code.toLowerCase().includes(q) ||
        row.designation.toLowerCase().includes(q)
      )
    })
  }, [rows, search, showCustomOnly, hasModuleCustom])

  const customCount = useMemo(() => rows.filter(r => hasModuleCustom(r)).length, [rows, hasModuleCustom])

  const getState = (row: OverviewRow, key: string): 'default' | 'allow' | 'deny' => {
    const { allow, deny } = getOverrides(row)

    if (deny.includes(key)) return 'deny'
    if (allow.includes(key)) return 'allow'

    return 'default'
  }

  const isDefaultOn = (role: string, key: string): boolean =>
    (roleDefaults[role] || []).some(p => matchesWildcard(p, key))

  const setPermissionState = (row: OverviewRow, key: string, next: 'default' | 'allow' | 'deny' | null) => {
    if (!next) return
    const cur = getOverrides(row)
    const allow = cur.allow.filter(k => k !== key)
    const deny = cur.deny.filter(k => k !== key)

    if (next === 'allow') allow.push(key)
    if (next === 'deny') deny.push(key)

    setDrafts(prev => ({ ...prev, [row._id]: { allow, deny } }))
  }

  const handleSaveRow = async (row: OverviewRow) => {
    const draft = drafts[row._id]

    if (!draft) return
    setSavingId(row._id)
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/employees/${row._id}/permissions`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({ allow: draft.allow, deny: draft.deny })
      })
      const data = await res.json().catch(() => ({}))

      if (!res.ok) throw new Error(data?.message || 'Failed to save access.')

      setRows(prev =>
        prev.map(r => (r._id === row._id ? { ...r, allow: data.allow || [], deny: data.deny || [] } : r))
      )
      setDrafts(prev => {
        const copy = { ...prev }

        delete copy[row._id]

        return copy
      })

      const me = getStoredUser()

      if (String(me?.id) === String(row._id)) await syncMyPermissions(true)

      toast.success(`${row.name} ka ${title} access update ho gaya!`)
    } catch (err: any) {
      toast.error(err?.message || 'Error saving access.')
    } finally {
      setSavingId(null)
    }
  }

  if (!isAdmin) return null

  return (
    <>
      <Tooltip title={`Manage ${title} access`} arrow>
        <Button
          variant={buttonVariant}
          size='small'
          startIcon={<ManageAccountsIcon fontSize='small' />}
          onClick={() => {
            setOpen(true)
            loadAccess()
          }}
          sx={{
            borderRadius: '3rem',
            fontWeight: 600,
            textTransform: 'none',
            whiteSpace: 'nowrap',
            ...sx
          }}
        >
          {label}
        </Button>
      </Tooltip>

      <Dialog
        open={open}
        onClose={() => !savingId && setOpen(false)}
        fullWidth
        maxWidth='md'
        PaperProps={{ sx: { borderRadius: 3, overflow: 'hidden' } }}
      >
        <DialogTitle
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            bgcolor: alpha(theme.palette.primary.main, isDark ? 0.12 : 0.05),
            borderBottom: '1px solid',
            borderColor: 'divider',
            py: 1.75
          }}
        >
          <Box display='flex' alignItems='center' gap={1.25}>
            <ManageAccountsIcon color='primary' />
            <Box>
              <Typography variant='h6' fontWeight={700} sx={{ lineHeight: 1.2 }}>
                {title} — Access
              </Typography>
             
            </Box>
          </Box>
          <IconButton onClick={() => setOpen(false)} size='small' disabled={Boolean(savingId)}>
            <CloseIcon fontSize='small' />
          </IconButton>
        </DialogTitle>

        <DialogContent sx={{ pt: 2.25 }}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1.5}
            alignItems={{ xs: 'stretch', sm: 'center' }}
            justifyContent='space-between'
            sx={{ mb: 2 }}
          >
            <TextField
              size='small'
              placeholder='Search employee by name, email or code...'
              value={search}
              onChange={e => setSearch(e.target.value)}
              sx={{ flex: 1, maxWidth: { sm: 340 } }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position='start'>
                    <SearchIcon fontSize='small' color='action' />
                  </InputAdornment>
                ),
                endAdornment: search ? (
                  <InputAdornment position='end'>
                    <IconButton size='small' onClick={() => setSearch('')}>
                      <CloseIcon fontSize='small' />
                    </IconButton>
                  </InputAdornment>
                ) : null
              }}
            />
            <Stack direction='row' spacing={1}>
              <Chip
                label={`All (${rows.length})`}
                size='small'
                color={!showCustomOnly ? 'primary' : 'default'}
                variant={!showCustomOnly ? 'filled' : 'outlined'}
                onClick={() => setShowCustomOnly(false)}
                sx={{ fontWeight: 600 }}
              />
              <Chip
                label={`Custom Access (${customCount})`}
                size='small'
                color={showCustomOnly ? 'warning' : 'default'}
                variant={showCustomOnly ? 'filled' : 'outlined'}
                onClick={() => setShowCustomOnly(true)}
                sx={{ fontWeight: 600 }}
              />
            </Stack>
          </Stack>

          <Divider sx={{ mb: 2 }} />

          {loading ? (
            <Box sx={{ py: 6, display: 'flex', justifyContent: 'center' }}>
              <CircularProgress />
            </Box>
          ) : filteredRows.length === 0 ? (
            <Box sx={{ py: 6, textAlign: 'center' }}>
              <Typography variant='body2' color='text.secondary'>
                No employees match this filter.
              </Typography>
            </Box>
          ) : (
            <Stack spacing={1.5} sx={{ maxHeight: 460, overflowY: 'auto', pr: 0.5 }}>
              {filteredRows.map(row => {
                const dirty = Boolean(drafts[row._id])
                const cur = getOverrides(row)

                return (
                  <Box
                    key={row._id}
                    sx={{
                      p: 1.75,
                      borderRadius: 2.5,
                      border: '1px solid',
                      borderColor: dirty
                        ? alpha(theme.palette.primary.main, 0.5)
                        : hasModuleCustom(row)
                          ? alpha(theme.palette.warning.main, 0.35)
                          : 'divider',
                      bgcolor: dirty
                        ? alpha(theme.palette.primary.main, isDark ? 0.08 : 0.03)
                        : 'transparent'
                    }}
                  >
                    <Stack
                      direction={{ xs: 'column', sm: 'row' }}
                      justifyContent='space-between'
                      alignItems={{ xs: 'flex-start', sm: 'center' }}
                      gap={1}
                      sx={{ mb: 1.25 }}
                    >
                      <Box display='flex' alignItems='center' gap={1.25} minWidth={0}>
                        <Avatar src={row.image} alt={row.name} sx={{ width: 34, height: 34 }}>
                          {row.name.charAt(0).toUpperCase()}
                        </Avatar>
                        <Box minWidth={0}>
                          <Box display='flex' alignItems='center' gap={0.75} flexWrap='wrap'>
                            <Typography variant='body2' fontWeight={700} noWrap>
                              {row.name}
                            </Typography>
                            <Chip label={row.roleLabel} size='small' sx={{ height: 18, fontSize: '0.64rem', fontWeight: 700 }} />
                            {cur.deny.includes('*.delete') && (
                              <Chip
                                label='Global Delete Blocked'
                                size='small'
                                color='error'
                                variant='outlined'
                                sx={{ height: 18, fontSize: '0.62rem', fontWeight: 700 }}
                              />
                            )}
                          </Box>
                          <Typography variant='caption' color='text.secondary' noWrap display='block'>
                            {row.designation} {row.code ? `• ${row.code}` : ''} • {row.email}
                          </Typography>
                        </Box>
                      </Box>

                      {dirty && (
                        <Button
                          size='small'
                          variant='contained'
                          startIcon={<SaveIcon fontSize='small' />}
                          onClick={() => handleSaveRow(row)}
                          disabled={savingId === row._id}
                          sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700 }}
                        >
                          {savingId === row._id ? 'Saving...' : 'Save'}
                        </Button>
                      )}
                    </Stack>

                    <Stack spacing={0.75}>
                      {modulePermissions.map(perm => {
                        const state = getState(row, perm.key)
                        const defOn = isDefaultOn(row.role_priority, perm.key)
                        const blockedByWildcard =
                          perm.key.endsWith('.delete') && cur.deny.includes('*.delete')

                        return (
                          <Box
                            key={perm.key}
                            sx={{
                              display: 'flex',
                              alignItems: { xs: 'flex-start', sm: 'center' },
                              justifyContent: 'space-between',
                              flexDirection: { xs: 'column', sm: 'row' },
                              gap: 0.75,
                              py: 0.5,
                              px: 1,
                              borderRadius: 1.5,
                              bgcolor: isDark ? alpha('#fff', 0.025) : alpha('#000', 0.02)
                            }}
                          >
                            <Box display='flex' alignItems='center' gap={0.75} flexWrap='wrap'>
                              <Typography variant='caption' fontWeight={700}>
                                {perm.label}
                              </Typography>
                              <Typography variant='caption' color='text.secondary' sx={{ fontSize: '0.66rem' }}>
                                (Default: {defOn ? 'ON' : 'OFF'})
                              </Typography>
                              {blockedByWildcard && (
                                <Chip
                                  label='Denied via *.delete'
                                  size='small'
                                  color='error'
                                  sx={{ height: 16, fontSize: '0.6rem', fontWeight: 700 }}
                                />
                              )}
                            </Box>
                            <ToggleButtonGroup
                              exclusive
                              size='small'
                              value={state}
                              onChange={(_, next) => setPermissionState(row, perm.key, next)}
                            >
                              <ToggleButton value='default' sx={{ py: 0.25, px: 1.25, fontSize: '0.7rem', textTransform: 'none', fontWeight: 600 }}>
                                Default
                              </ToggleButton>
                              <ToggleButton value='allow' color='success' sx={{ py: 0.25, px: 1.25, fontSize: '0.7rem', textTransform: 'none', fontWeight: 600 }}>
                                Allow
                              </ToggleButton>
                              <ToggleButton value='deny' color='error' sx={{ py: 0.25, px: 1.25, fontSize: '0.7rem', textTransform: 'none', fontWeight: 600 }}>
                                Deny
                              </ToggleButton>
                            </ToggleButtonGroup>
                          </Box>
                        )
                      })}
                    </Stack>
                  </Box>
                )
              })}
            </Stack>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 1.75, borderTop: '1px solid', borderColor: 'divider', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
          <Button
            component={Link}
            href='/access-control'
            size='small'
            endIcon={<OpenInNewIcon fontSize='small' />}
            onClick={() => setOpen(false)}
            sx={{ textTransform: 'none', fontWeight: 600 }}
          >
            All Access Settings
          </Button>
          <Button onClick={() => setOpen(false)} color='inherit' sx={{ textTransform: 'none', fontWeight: 600 }}>
            Close
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}
