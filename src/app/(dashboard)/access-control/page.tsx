'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'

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
  FormControl,
  Grid,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
  alpha,
  useTheme
} from '@mui/material'
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings'
import SearchIcon from '@mui/icons-material/Search'
import CloseIcon from '@mui/icons-material/Close'
import TuneIcon from '@mui/icons-material/Tune'
import BlockIcon from '@mui/icons-material/Block'
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline'
import SecurityIcon from '@mui/icons-material/Security'
import PeopleOutlineIcon from '@mui/icons-material/PeopleOutline'
import RefreshIcon from '@mui/icons-material/Refresh'
import SaveIcon from '@mui/icons-material/Save'
import RestartAltIcon from '@mui/icons-material/RestartAlt'
import { toast, ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'

import { getStoredUser, syncMyPermissions } from '@/utility/permissions'

interface PermissionItem {
  key: string
  label: string
  group: string
  description: string
}

interface PermissionPreset {
  id: string
  label: string
  description: string
  allow: string[]
  deny: string[]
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
  effective: string[]
}

type FilterMode = 'all' | 'custom' | 'restricted' | 'admins' | 'subadmins'

const DEFAULT_ROLE_LABELS: Record<string, string> = {
  '0': 'Super Admin',
  '1': 'Admin',
  '2': 'Manager',
  '3': 'Employee',
  '4': 'Role 4',
  '5': 'Role 5',
  '6': 'Sub Admin'
}

const QUICK_PRESETS: PermissionPreset[] = [
  {
    id: 'reset',
    label: 'Role Default',
    description: 'Clear all custom overrides and revert to role defaults.',
    allow: [],
    deny: []
  },
  {
    id: 'admin_no_delete',
    label: 'Admin (No Delete / No Break Edit)',
    description: 'Full access except deleting anything or editing breaks.',
    allow: [],
    deny: ['*.delete', 'breaks.edit']
  },
  {
    id: 'no_delete',
    label: 'Block All Deletes',
    description: 'Block delete actions across every module.',
    allow: [],
    deny: ['*.delete']
  },
  {
    id: 'break_viewer',
    label: 'Break Viewer (Read-Only)',
    description: 'Allow viewing all employees breaks without editing.',
    allow: ['breaks.view_all'],
    deny: ['breaks.edit', 'breaks.delete']
  },
  {
    id: 'hr_safe',
    label: 'HR Safe (No Delete)',
    description: 'Employees, Breaks view, Attendance view, Leaves, Holidays & Visitors without delete.',
    allow: [
      'employees.view',
      'employees.create',
      'employees.edit',
      'employees.export',
      'breaks.view_all',
      'attendance.view_all',
      'leaves.view_all',
      'leaves.approve',
      'holidays.export',
      'visitors.view_all'
    ],
    deny: ['*.delete', 'breaks.edit']
  }
]

const matchesWildcard = (pattern: string, key: string): boolean => {
  if (pattern === '*' || pattern === key) return true
  if (pattern.startsWith('*.')) return key.endsWith(pattern.slice(1))
  if (pattern.endsWith('.*')) return key.startsWith(pattern.slice(0, -1))

  return false
}

const getRoleChipStyle = (role: string, isDark: boolean) => {
  if (role === '0') {
    return {
      bgcolor: isDark ? 'rgba(168,85,247,0.22)' : 'rgba(147,51,234,0.1)',
      color: isDark ? '#d8b4fe' : '#7e22ce',
      borderColor: isDark ? 'rgba(192,132,252,0.35)' : 'rgba(147,51,234,0.25)'
    }
  }
  if (role === '1') {
    return {
      bgcolor: isDark ? 'rgba(59,130,246,0.22)' : 'rgba(37,99,235,0.1)',
      color: isDark ? '#93c5fd' : '#1d4ed8',
      borderColor: isDark ? 'rgba(96,165,250,0.35)' : 'rgba(37,99,235,0.24)'
    }
  }
  if (role === '6') {
    return {
      bgcolor: isDark ? 'rgba(245,158,11,0.22)' : 'rgba(217,119,6,0.1)',
      color: isDark ? '#fcd34d' : '#b45309',
      borderColor: isDark ? 'rgba(251,191,36,0.35)' : 'rgba(217,119,6,0.24)'
    }
  }
  if (role === '2') {
    return {
      bgcolor: isDark ? 'rgba(16,185,129,0.2)' : 'rgba(5,150,105,0.1)',
      color: isDark ? '#6ee7b7' : '#047857',
      borderColor: isDark ? 'rgba(52,211,153,0.3)' : 'rgba(5,150,105,0.22)'
    }
  }

  return {
    bgcolor: isDark ? 'rgba(148,163,184,0.16)' : 'rgba(100,116,139,0.08)',
    color: isDark ? '#cbd5e1' : '#475569',
    borderColor: isDark ? 'rgba(148,163,184,0.28)' : 'rgba(100,116,139,0.2)'
  }
}

const StatCard = ({
  icon,
  label,
  value,
  accent
}: {
  icon: React.ReactNode
  label: string
  value: number
  accent: string
}) => {
  const theme = useTheme()
  const isDark = theme.palette.mode === 'dark'

  return (
    <Paper
      elevation={0}
      sx={{
        p: 2.25,
        borderRadius: 3,
        border: '1px solid',
        borderColor: alpha(accent, isDark ? 0.3 : 0.18),
        bgcolor: alpha(accent, isDark ? 0.1 : 0.04),
        display: 'flex',
        alignItems: 'center',
        gap: 1.75,
        height: '100%'
      }}
    >
      <Box
        sx={{
          width: 44,
          height: 44,
          borderRadius: 2.5,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: alpha(accent, isDark ? 0.24 : 0.14),
          color: accent,
          flexShrink: 0
        }}
      >
        {icon}
      </Box>
      <Box>
        <Typography variant='h5' fontWeight={800} sx={{ lineHeight: 1.1 }}>
          {value}
        </Typography>
        <Typography variant='caption' color='text.secondary' fontWeight={600}>
          {label}
        </Typography>
      </Box>
    </Paper>
  )
}

export default function AccessControlPage() {
  const theme = useTheme()
  const isDark = theme.palette.mode === 'dark'

  const [currentUser, setCurrentUser] = useState<any>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [catalog, setCatalog] = useState<PermissionItem[]>([])
  const [roleDefaults, setRoleDefaults] = useState<Record<string, string[]>>({})
  const [roleLabels, setRoleLabels] = useState<Record<string, string>>(DEFAULT_ROLE_LABELS)
  const [rows, setRows] = useState<OverviewRow[]>([])

  const [search, setSearch] = useState('')
  const [filterMode, setFilterMode] = useState<FilterMode>('all')

  const [selectedRow, setSelectedRow] = useState<OverviewRow | null>(null)
  const [draftRole, setDraftRole] = useState('3')
  const [draftAllow, setDraftAllow] = useState<string[]>([])
  const [draftDeny, setDraftDeny] = useState<string[]>([])

  useEffect(() => {
    setCurrentUser(getStoredUser())
  }, [])

  const isAdminActor = ['0', '1'].includes(String(currentUser?.role ?? ''))

  const getHeaders = useCallback(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
    const user = getStoredUser()

    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token} ${user?.company_id || ''}` } : {})
    }
  }, [])

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const base = process.env.NEXT_PUBLIC_APP_URL
      const headers = getHeaders()

      const [catRes, ovRes] = await Promise.all([
        fetch(`${base}/employees/access-control/catalog`, { headers }),
        fetch(`${base}/employees/access-control/overview`, { headers })
      ])

      if (!catRes.ok || !ovRes.ok) {
        const errData = await ovRes.json().catch(() => ({}))

        throw new Error(errData?.message || 'Failed to load access control data.')
      }

      const catData = await catRes.json()
      const ovData = await ovRes.json()

      setCatalog(catData.catalog || [])
      setRoleDefaults(catData.roleDefaults || {})
      if (catData.roleLabels) setRoleLabels(catData.roleLabels)
      setRows(ovData.employees || [])
    } catch (err: any) {
      toast.error(err?.message || 'Could not load access control.')
    } finally {
      setLoading(false)
    }
  }, [getHeaders])

  useEffect(() => {
    if (isAdminActor) {
      loadData()
    } else if (currentUser?.id) {
      setLoading(false)
    }
  }, [isAdminActor, currentUser?.id, loadData])

  const stats = useMemo(
    () => ({
      totalEmployees: rows.length,
      customCount: rows.filter(r => r.allow.length > 0 || r.deny.length > 0).length,
      restrictedCount: rows.filter(r => r.deny.length > 0).length,
      adminCount: rows.filter(r => r.role_priority === '0' || r.role_priority === '1').length,
      subAdminCount: rows.filter(r => r.role_priority === '6').length,
      deleteBlockedCount: rows.filter(r => r.deny.includes('*.delete')).length
    }),
    [rows]
  )

  const groupedCatalog = useMemo(() => {
    const map = new Map<string, PermissionItem[]>()

    for (const item of catalog) {
      const list = map.get(item.group) || []

      list.push(item)
      map.set(item.group, list)
    }

    return Array.from(map.entries())
  }, [catalog])

  const permissionLabelMap = useMemo(() => {
    const map = new Map<string, string>()

    for (const item of catalog) map.set(item.key, item.label)

    return map
  }, [catalog])

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase()

    return rows.filter(r => {
      const hasCustom = r.allow.length > 0 || r.deny.length > 0

      if (filterMode === 'custom' && !hasCustom) return false
      if (filterMode === 'restricted' && r.deny.length === 0) return false
      if (filterMode === 'admins' && !['0', '1'].includes(r.role_priority)) return false
      if (filterMode === 'subadmins' && r.role_priority !== '6') return false

      if (!q) return true

      return (
        r.name.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        r.code.toLowerCase().includes(q) ||
        r.designation.toLowerCase().includes(q)
      )
    })
  }, [rows, search, filterMode])

  const openEditor = (row: OverviewRow) => {
    setSelectedRow(row)
    setDraftRole(row.role_priority)
    setDraftAllow([...row.allow])
    setDraftDeny([...row.deny])
  }

  const closeEditor = () => {
    if (saving) return
    setSelectedRow(null)
  }

  const getDraftState = (key: string): 'default' | 'allow' | 'deny' => {
    if (draftDeny.includes(key)) return 'deny'
    if (draftAllow.includes(key)) return 'allow'

    return 'default'
  }

  const getDefaultAllowed = (key: string): boolean =>
    (roleDefaults[draftRole] || []).some(p => matchesWildcard(p, key))

  const handleTogglePermission = (key: string, next: 'default' | 'allow' | 'deny' | null) => {
    if (!next) return
    setDraftAllow(prev => prev.filter(k => k !== key))
    setDraftDeny(prev => prev.filter(k => k !== key))
    if (next === 'allow') setDraftAllow(prev => [...prev, key])
    if (next === 'deny') setDraftDeny(prev => [...prev, key])
  }

  const handleSave = async () => {
    if (!selectedRow) return
    setSaving(true)
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/employees/${selectedRow._id}/permissions`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({
          role_priority: draftRole,
          allow: draftAllow,
          deny: draftDeny
        })
      })
      const data = await res.json().catch(() => ({}))

      if (!res.ok) throw new Error(data?.message || 'Failed to save permissions.')

      toast.success(`${selectedRow.name} ka access update ho gaya!`)
      if (String(currentUser?.id) === String(selectedRow._id)) {
        await syncMyPermissions(true)
      }
      setSelectedRow(null)
      await loadData()
    } catch (err: any) {
      toast.error(err?.message || 'Error saving permissions.')
    } finally {
      setSaving(false)
    }
  }

  if (!loading && !isAdminActor) {
    return (
      <Box sx={{ p: 4 }}>
        <Paper
          elevation={0}
          sx={{ p: 5, borderRadius: 3, border: '1px solid', borderColor: 'error.light', textAlign: 'center' }}
        >
          <BlockIcon color='error' sx={{ fontSize: 48, mb: 1.5 }} />
          <Typography variant='h5' fontWeight={700}>
            Admin Access Required
          </Typography>
          <Typography variant='body2' color='text.secondary' sx={{ mt: 0.75 }}>
            Only Admins can view and manage employee access permissions.
          </Typography>
        </Paper>
      </Box>
    )
  }

  return (
    <>
      <ToastContainer position='top-center' autoClose={3000} />
      <Box sx={{ p: { xs: 2, md: 3 } }}>
        {/* Header */}
        <Box
          display='flex'
          justifyContent='space-between'
          alignItems={{ xs: 'flex-start', sm: 'center' }}
          flexDirection={{ xs: 'column', sm: 'row' }}
          gap={2}
          mb={3}
        >
          <Box display='flex' alignItems='center' gap={1.5}>
            <Box
              sx={{
                width: 44,
                height: 44,
                borderRadius: 2.5,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                bgcolor: alpha(theme.palette.primary.main, 0.12),
                color: 'primary.main'
              }}
            >
              <AdminPanelSettingsIcon />
            </Box>
            <Box>
              <Typography variant='h4' fontWeight={800} sx={{ lineHeight: 1.15 }}>
                Access Control
              </Typography>
              <Typography variant='body2' color='text.secondary'>
                Ek hi jagah se har employee ka saara access dekho, do ya hatao
              </Typography>
            </Box>
          </Box>
          <Button
            variant='outlined'
            startIcon={<RefreshIcon />}
            onClick={loadData}
            disabled={loading}
            sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
          >
            Refresh
          </Button>
        </Box>

        {/* KPI Cards */}
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={6} md={3}>
            <StatCard
              icon={<PeopleOutlineIcon />}
              label='Total Active Employees'
              value={stats.totalEmployees}
              accent={theme.palette.primary.main}
            />
          </Grid>
          <Grid item xs={6} md={3}>
            <StatCard
              icon={<TuneIcon />}
              label='Custom Access Given'
              value={stats.customCount}
              accent={theme.palette.warning.main}
            />
          </Grid>
          <Grid item xs={6} md={3}>
            <StatCard
              icon={<SecurityIcon />}
              label='Admins / Sub Admins'
              value={stats.adminCount + stats.subAdminCount}
              accent={theme.palette.info.main}
            />
          </Grid>
          <Grid item xs={6} md={3}>
            <StatCard
              icon={<BlockIcon />}
              label='Delete Blocked'
              value={stats.deleteBlockedCount}
              accent={theme.palette.error.main}
            />
          </Grid>
        </Grid>

        {/* Search & Filters */}
        <Paper elevation={0} sx={{ p: 2, mb: 2.5, borderRadius: 3, border: '1px solid', borderColor: 'divider' }}>
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={2}
            alignItems={{ xs: 'stretch', md: 'center' }}
            justifyContent='space-between'
          >
            <TextField
              size='small'
              placeholder='Search by name, email, code, designation...'
              value={search}
              onChange={e => setSearch(e.target.value)}
              sx={{ minWidth: { md: 320 } }}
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

            <Stack direction='row' spacing={1} flexWrap='wrap' useFlexGap>
              {(
                [
                  { id: 'all', label: `All (${stats.totalEmployees})` },
                  { id: 'custom', label: `Custom (${stats.customCount})` },
                  { id: 'restricted', label: `Restricted (${stats.restrictedCount})` },
                  { id: 'admins', label: `Admins (${stats.adminCount})` },
                  { id: 'subadmins', label: `Sub Admins (${stats.subAdminCount})` }
                ] as Array<{ id: FilterMode; label: string }>
              ).map(chip => (
                <Chip
                  key={chip.id}
                  label={chip.label}
                  onClick={() => setFilterMode(chip.id)}
                  color={filterMode === chip.id ? 'primary' : 'default'}
                  variant={filterMode === chip.id ? 'filled' : 'outlined'}
                  sx={{ fontWeight: 600 }}
                />
              ))}
            </Stack>
          </Stack>
        </Paper>

        {/* Overview Table */}
        <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
          {loading ? (
            <Box sx={{ py: 8, display: 'flex', justifyContent: 'center' }}>
              <CircularProgress />
            </Box>
          ) : (
            <TableContainer sx={{ maxHeight: 620 }}>
              <Table stickyHeader size='small'>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700, minWidth: 230 }}>Employee</TableCell>
                    <TableCell sx={{ fontWeight: 700, minWidth: 120 }}>Role</TableCell>
                    <TableCell sx={{ fontWeight: 700, minWidth: 220 }}>Extra Allowed (+)</TableCell>
                    <TableCell sx={{ fontWeight: 700, minWidth: 220 }}>Blocked / Denied (−)</TableCell>
                    <TableCell sx={{ fontWeight: 700, minWidth: 120 }} align='right'>
                      Action
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredRows.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} align='center' sx={{ py: 6 }}>
                        <Typography variant='body2' color='text.secondary'>
                          No employees match your filter.
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredRows.map(row => {
                      const hasCustom = row.allow.length > 0 || row.deny.length > 0

                      return (
                        <TableRow key={row._id} hover>
                          <TableCell>
                            <Box display='flex' alignItems='center' gap={1.5}>
                              <Avatar src={row.image} alt={row.name} sx={{ width: 38, height: 38 }}>
                                {row.name.charAt(0).toUpperCase()}
                              </Avatar>
                              <Box minWidth={0}>
                                <Typography variant='body2' fontWeight={700} noWrap>
                                  {row.name}
                                </Typography>
                                <Typography variant='caption' color='text.secondary' noWrap display='block'>
                                  {row.designation} {row.code ? `• ${row.code}` : ''}
                                </Typography>
                                <Typography variant='caption' color='text.secondary' noWrap display='block' sx={{ fontSize: '0.68rem' }}>
                                  {row.email}
                                </Typography>
                              </Box>
                            </Box>
                          </TableCell>

                          <TableCell>
                            <Chip
                              label={row.roleLabel}
                              size='small'
                              sx={{
                                fontWeight: 700,
                                fontSize: '0.7rem',
                                border: '1px solid',
                                ...getRoleChipStyle(row.role_priority, isDark)
                              }}
                            />
                          </TableCell>

                          <TableCell>
                            {row.allow.length === 0 ? (
                              <Typography variant='caption' color='text.secondary'>
                                Role default
                              </Typography>
                            ) : (
                              <Stack direction='row' spacing={0.5} flexWrap='wrap' useFlexGap>
                                {row.allow.map(k => (
                                  <Tooltip key={k} title={k} arrow>
                                    <Chip
                                      label={`+ ${permissionLabelMap.get(k) || k}`}
                                      size='small'
                                      sx={{
                                        height: 22,
                                        fontSize: '0.68rem',
                                        fontWeight: 600,
                                        bgcolor: alpha(theme.palette.success.main, isDark ? 0.2 : 0.1),
                                        color: isDark ? theme.palette.success.light : theme.palette.success.dark
                                      }}
                                    />
                                  </Tooltip>
                                ))}
                              </Stack>
                            )}
                          </TableCell>

                          <TableCell>
                            {row.deny.length === 0 ? (
                              <Typography variant='caption' color='text.secondary'>
                                None
                              </Typography>
                            ) : (
                              <Stack direction='row' spacing={0.5} flexWrap='wrap' useFlexGap>
                                {row.deny.map(k => (
                                  <Tooltip key={k} title={k} arrow>
                                    <Chip
                                      label={`− ${permissionLabelMap.get(k) || k}`}
                                      size='small'
                                      sx={{
                                        height: 22,
                                        fontSize: '0.68rem',
                                        fontWeight: 700,
                                        bgcolor: alpha(theme.palette.error.main, isDark ? 0.22 : 0.1),
                                        color: isDark ? theme.palette.error.light : theme.palette.error.dark
                                      }}
                                    />
                                  </Tooltip>
                                ))}
                              </Stack>
                            )}
                          </TableCell>

                          <TableCell align='right'>
                            <Button
                              size='small'
                              variant={hasCustom ? 'contained' : 'outlined'}
                              startIcon={<TuneIcon fontSize='small' />}
                              onClick={() => openEditor(row)}
                              sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
                            >
                              Manage
                            </Button>
                          </TableCell>
                        </TableRow>
                      )
                    })
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Paper>

        {/* Manage Access Dialog */}
        <Dialog
          open={Boolean(selectedRow)}
          onClose={closeEditor}
          fullWidth
          maxWidth='md'
          PaperProps={{ sx: { borderRadius: 3, overflow: 'hidden' } }}
        >
          {selectedRow && (
            <>
              <DialogTitle
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 2,
                  pb: 1.5,
                  bgcolor: alpha(theme.palette.primary.main, isDark ? 0.1 : 0.04),
                  borderBottom: '1px solid',
                  borderColor: 'divider'
                }}
              >
                <Box display='flex' alignItems='center' gap={1.5} minWidth={0}>
                  <Avatar src={selectedRow.image} alt={selectedRow.name} sx={{ width: 46, height: 46 }} />
                  <Box minWidth={0}>
                    <Typography variant='h6' fontWeight={700} noWrap>
                      {selectedRow.name}
                    </Typography>
                    <Typography variant='caption' color='text.secondary' noWrap display='block'>
                      {selectedRow.designation} • {selectedRow.email}
                    </Typography>
                  </Box>
                </Box>
                <IconButton onClick={closeEditor} size='small'>
                  <CloseIcon />
                </IconButton>
              </DialogTitle>

              <DialogContent sx={{ pt: 2.5 }}>
                <Grid container spacing={2} alignItems='center' sx={{ mb: 2 }}>
                  <Grid item xs={12} sm={4}>
                    <FormControl fullWidth size='small'>
                      <InputLabel id='base-role-label'>Base Role</InputLabel>
                      <Select
                        labelId='base-role-label'
                        label='Base Role'
                        value={draftRole}
                        onChange={e => setDraftRole(String(e.target.value))}
                      >
                        {Object.entries(roleLabels).map(([val, label]) => (
                          <MenuItem key={val} value={val}>
                            {label}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={12} sm={8}>
                    <Typography variant='caption' color='text.secondary' display='block' fontWeight={600} sx={{ mb: 0.75 }}>
                      Quick Presets (1-click)
                    </Typography>
                    <Stack direction='row' spacing={0.75} flexWrap='wrap' useFlexGap>
                      {QUICK_PRESETS.map(preset => (
                        <Tooltip key={preset.id} title={preset.description} arrow>
                          <Chip
                            label={preset.label}
                            size='small'
                            onClick={() => {
                              setDraftAllow([...preset.allow])
                              setDraftDeny([...preset.deny])
                            }}
                            icon={preset.id === 'reset' ? <RestartAltIcon /> : undefined}
                            variant='outlined'
                            sx={{ fontWeight: 600, cursor: 'pointer' }}
                          />
                        </Tooltip>
                      ))}
                    </Stack>
                  </Grid>
                </Grid>

                <Divider sx={{ mb: 2 }} />

                <Stack spacing={2.25}>
                  {groupedCatalog.map(([groupName, items]) => (
                    <Box key={groupName}>
                      <Typography
                        variant='overline'
                        color='text.secondary'
                        fontWeight={800}
                        sx={{ letterSpacing: 1, display: 'block', mb: 1 }}
                      >
                        {groupName}
                      </Typography>
                      <Stack spacing={1}>
                        {items.map(item => {
                          const state = getDraftState(item.key)
                          const defAllowed = getDefaultAllowed(item.key)
                          const blockedByWildcard =
                            item.key !== '*.delete' &&
                            item.key.endsWith('.delete') &&
                            draftDeny.includes('*.delete')

                          return (
                            <Box
                              key={item.key}
                              sx={{
                                p: 1.25,
                                px: 1.75,
                                borderRadius: 2,
                                border: '1px solid',
                                borderColor:
                                  state === 'deny' || blockedByWildcard
                                    ? alpha(theme.palette.error.main, 0.35)
                                    : state === 'allow'
                                      ? alpha(theme.palette.success.main, 0.35)
                                      : 'divider',
                                bgcolor:
                                  state === 'deny' || blockedByWildcard
                                    ? alpha(theme.palette.error.main, isDark ? 0.08 : 0.03)
                                    : state === 'allow'
                                      ? alpha(theme.palette.success.main, isDark ? 0.08 : 0.03)
                                      : 'transparent',
                                display: 'flex',
                                alignItems: { xs: 'flex-start', sm: 'center' },
                                justifyContent: 'space-between',
                                flexDirection: { xs: 'column', sm: 'row' },
                                gap: 1.25
                              }}
                            >
                              <Box minWidth={0}>
                                <Box display='flex' alignItems='center' gap={0.75} flexWrap='wrap'>
                                  <Typography variant='body2' fontWeight={700}>
                                    {item.label}
                                  </Typography>
                                  <Chip
                                    label={defAllowed ? 'Default: ON' : 'Default: OFF'}
                                    size='small'
                                    sx={{
                                      height: 18,
                                      fontSize: '0.62rem',
                                      fontWeight: 700,
                                      bgcolor: alpha(
                                        defAllowed ? theme.palette.info.main : theme.palette.text.secondary,
                                        0.1
                                      ),
                                      color: defAllowed ? 'info.main' : 'text.secondary'
                                    }}
                                  />
                                  {blockedByWildcard && (
                                    <Chip
                                      label='Blocked by *.delete'
                                      size='small'
                                      color='error'
                                      variant='outlined'
                                      sx={{ height: 18, fontSize: '0.62rem', fontWeight: 700 }}
                                    />
                                  )}
                                </Box>
                                <Typography variant='caption' color='text.secondary'>
                                  {item.description}
                                </Typography>
                              </Box>

                              <ToggleButtonGroup
                                exclusive
                                size='small'
                                value={state}
                                onChange={(_, next) => handleTogglePermission(item.key, next)}
                                sx={{ flexShrink: 0 }}
                              >
                                <ToggleButton value='default' sx={{ px: 1.5, textTransform: 'none', fontWeight: 600 }}>
                                  Default
                                </ToggleButton>
                                <ToggleButton value='allow' color='success' sx={{ px: 1.5, textTransform: 'none', fontWeight: 600 }}>
                                  Allow
                                </ToggleButton>
                                <ToggleButton value='deny' color='error' sx={{ px: 1.5, textTransform: 'none', fontWeight: 600 }}>
                                  Deny
                                </ToggleButton>
                              </ToggleButtonGroup>
                            </Box>
                          )
                        })}
                      </Stack>
                    </Box>
                  ))}
                </Stack>
              </DialogContent>

              <DialogActions
                sx={{
                  px: 3,
                  py: 2,
                  borderTop: '1px solid',
                  borderColor: 'divider',
                  bgcolor: isDark ? alpha('#fff', 0.02) : alpha('#000', 0.02),
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 1
                }}
              >
                <Stack direction='row' spacing={1} alignItems='center'>
                  <Chip
                    icon={<CheckCircleOutlineIcon />}
                    label={`${draftAllow.length} Allowed`}
                    size='small'
                    color='success'
                    variant='outlined'
                    sx={{ fontWeight: 700 }}
                  />
                  <Chip
                    icon={<BlockIcon />}
                    label={`${draftDeny.length} Denied`}
                    size='small'
                    color='error'
                    variant='outlined'
                    sx={{ fontWeight: 700 }}
                  />
                </Stack>
                <Stack direction='row' spacing={1}>
                  <Button onClick={closeEditor} disabled={saving} color='inherit' sx={{ textTransform: 'none', fontWeight: 600 }}>
                    Cancel
                  </Button>
                  <Button
                    variant='contained'
                    startIcon={<SaveIcon />}
                    onClick={handleSave}
                    disabled={saving}
                    sx={{ borderRadius: 2, px: 2.5, textTransform: 'none', fontWeight: 700 }}
                  >
                    {saving ? 'Saving...' : 'Save Access'}
                  </Button>
                </Stack>
              </DialogActions>
            </>
          )}
        </Dialog>
      </Box>
    </>
  )
}
