'use client'

import React, { useCallback, useEffect, useState } from 'react'

import { useRouter } from 'next/navigation'

import {
  Avatar,
  Box,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  InputAdornment,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Tab,
  Tabs,
  TextField,
  Tooltip,
  Typography,
  alpha,
  useTheme
} from '@mui/material'
import AndroidRoundedIcon from '@mui/icons-material/AndroidRounded'
import AppleIcon from '@mui/icons-material/Apple'
import CloseIcon from '@mui/icons-material/Close'
import PhoneIphoneRoundedIcon from '@mui/icons-material/PhoneIphoneRounded'
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded'
import SearchRoundedIcon from '@mui/icons-material/SearchRounded'

interface DeviceUserItem {
  _id: string
  first_name: string
  last_name: string
  email: string
  designation: string
  location: string
  image: string
  code: string
  platform: 'android' | 'ios' | null
  app_version: string
  last_seen_at: string | null
}

interface DeviceStatsResponse {
  summary: {
    totalEmployees: number
    androidCount: number
    iosCount: number
    totalMobileUsers: number
    notUsingAppCount: number
  }
  androidUsers: DeviceUserItem[]
  iosUsers: DeviceUserItem[]
  untrackedUsers: DeviceUserItem[]
}

const emptyStats: DeviceStatsResponse = {
  summary: {
    totalEmployees: 0,
    androidCount: 0,
    iosCount: 0,
    totalMobileUsers: 0,
    notUsingAppCount: 0
  },
  androidUsers: [],
  iosUsers: [],
  untrackedUsers: []
}

const getInitials = (first?: string, last?: string) =>
  `${(first?.[0] || '').toUpperCase()}${(last?.[0] || '').toUpperCase()}` || 'U'

const formatLastSeen = (val?: string | null) => {
  if (!val) return ''
  const parsed = new Date(val)

  if (Number.isNaN(parsed.getTime())) return ''

  return parsed.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

const MobileDeviceStatsCard = () => {
  const theme = useTheme()
  const isDark = theme.palette.mode === 'dark'
  const router = useRouter()

  const [stats, setStats] = useState<DeviceStatsResponse>(emptyStats)
  const [loading, setLoading] = useState(true)
  const [backendPending, setBackendPending] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [activeTab, setActiveTab] = useState(0)
  const [search, setSearch] = useState('')

  const fetchStats = useCallback(async () => {
    try {
      setLoading(true)
      setBackendPending(false)
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') || '' : ''
      const user = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('user') || '{}') : {}
      const companyId = (typeof window !== 'undefined' ? localStorage.getItem('company_id') : '') || user?.company_id || ''

      if (!token) return

      const baseUrl = process.env.NEXT_PUBLIC_APP_URL

      const res = await fetch(`${baseUrl}/auth/mobile-device-stats`, {
        headers: {
          Authorization: `Bearer ${token} ${companyId}`,
          ...(companyId ? { 'x-company-id': companyId } : {})
        },
        cache: 'no-store'
      })

      if (res.ok) {
        const json = await res.json()

        if (json?.summary) {
          setStats(json)

          return
        }
      }

      // Fallback when live backend has not been updated/restarted with /auth/mobile-device-stats yet
      setBackendPending(true)

      const empRes = await fetch(`${baseUrl}/employees/get?page=1&limit=0&keyword=`, {
        headers: {
          Authorization: `Bearer ${token} ${companyId}`,
          'Content-Type': 'application/json'
        },
        cache: 'no-store'
      })

      if (!empRes.ok) return
      const empJson = await empRes.json()
      const employees: any[] = Array.isArray(empJson) ? empJson : empJson?.employees || []

      const androidUsers: DeviceUserItem[] = []
      const iosUsers: DeviceUserItem[] = []
      const untrackedUsers: DeviceUserItem[] = []

      const batchSize = 15

      for (let i = 0; i < employees.length; i += batchSize) {
        const chunk = employees.slice(i, i + batchSize)

        const chunkSessions = await Promise.all(
          chunk.map(e =>
            fetch(`${baseUrl}/auth/sessions/${e._id}`)
              .then(r => (r.ok ? r.json() : []))
              .catch(() => [])
          )
        )

        chunk.forEach((emp, idx) => {
          const sessions: any[] = Array.isArray(chunkSessions[idx]) ? chunkSessions[idx] : []
          let detected: 'android' | 'ios' | null = null
          let lastSeen: string | null = emp.mobile_last_seen_at || null

          if (emp.mobile_platform === 'android' || emp.mobile_platform === 'ios') {
            detected = emp.mobile_platform
          } else {
            for (const s of sessions) {
              const dn = String(s?.device_name || '').toLowerCase()

              if (dn.includes('android')) {
                detected = 'android'
                lastSeen = s?.last_active_at || s?.createdAt || null
                break
              }

              if (dn.includes('ios') || dn.includes('iphone') || dn.includes('ipad')) {
                detected = 'ios'
                lastSeen = s?.last_active_at || s?.createdAt || null
                break
              }
            }
          }

          const entry: DeviceUserItem = {
            _id: String(emp._id),
            first_name: emp.first_name || '',
            last_name: emp.last_name || '',
            email: emp.email || '',
            designation: emp.designation || '',
            location: emp.location || '',
            image: emp.image || '',
            code: emp.code || '',
            platform: detected,
            app_version: emp.mobile_app_version || '',
            last_seen_at: lastSeen
          }

          if (detected === 'android') androidUsers.push(entry)
          else if (detected === 'ios') iosUsers.push(entry)
          else untrackedUsers.push(entry)
        })
      }

      setStats({
        summary: {
          totalEmployees: employees.length,
          androidCount: androidUsers.length,
          iosCount: iosUsers.length,
          totalMobileUsers: androidUsers.length + iosUsers.length,
          notUsingAppCount: untrackedUsers.length
        },
        androidUsers,
        iosUsers,
        untrackedUsers
      })
    } catch (e) {
      console.error('Failed to fetch mobile device stats:', e)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchStats()
  }, [fetchStats])

  const { androidCount, iosCount, totalMobileUsers, totalEmployees, notUsingAppCount } = stats.summary

  const androidPct = totalMobileUsers > 0 ? Math.round((androidCount / totalMobileUsers) * 100) : 0
  const iosPct = totalMobileUsers > 0 ? 100 - androidPct : 0

  const openModalOnTab = (tab: number) => {
    setActiveTab(tab)
    setSearch('')
    setDialogOpen(true)
  }

  const currentTabUsers =
    activeTab === 0 ? stats.androidUsers : activeTab === 1 ? stats.iosUsers : stats.untrackedUsers

  const needle = search.trim().toLowerCase()

  const filteredUsers = needle
    ? currentTabUsers.filter(u => {
        const name = `${u.first_name} ${u.last_name}`.toLowerCase()
        const code = (u.code || '').toLowerCase()
        const desg = (u.designation || '').toLowerCase()
        const loc = (u.location || '').toLowerCase()

        return name.includes(needle) || code.includes(needle) || desg.includes(needle) || loc.includes(needle)
      })
    : currentTabUsers

  return (
    <>
      <Card
        sx={{
          borderRadius: '14px',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}
      >
        <CardContent sx={{ px: 4.5, pt: 4, pb: 4, flex: 1, display: 'flex', flexDirection: 'column', gap: 3 }}>
          {/* Header */}
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5 }}>
              <Box
                sx={{
                  width: 40,
                  height: 40,
                  borderRadius: '11px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: isDark ? alpha('#6366F1', 0.2) : 'linear-gradient(135deg, #EEF2FF 0%, #E0E7FF 100%)',
                  color: isDark ? '#A5B4FC' : '#3B2FD9',
                  flexShrink: 0
                }}
              >
                <PhoneIphoneRoundedIcon fontSize='small' />
              </Box>
              <Box>
                <Typography variant='h6' fontWeight={700} lineHeight={1.2}>
                  Mobile App Devices
                </Typography>
                <Typography variant='caption' color='text.secondary'>
                  Android vs Apple (iOS) breakdown across active employees
                </Typography>
              </Box>
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Chip
                label={`${totalMobileUsers} / ${totalEmployees} On App`}
                size='small'
                sx={{
                  fontWeight: 700,
                  bgcolor: isDark ? alpha('#6366F1', 0.18) : '#EEF2FF',
                  color: isDark ? '#A5B4FC' : '#3B2FD9'
                }}
              />
              <Tooltip title='Refresh device stats' arrow>
                <IconButton size='small' onClick={fetchStats} disabled={loading}>
                  <RefreshRoundedIcon fontSize='small' />
                </IconButton>
              </Tooltip>
            </Box>
          </Box>

          {loading ? (
            <Box sx={{ py: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1.5 }}>
              <CircularProgress size={20} />
              <Typography variant='body2' color='text.secondary'>
                Loading mobile app device breakdown...
              </Typography>
            </Box>
          ) : (
            <>
              {/* Split Progress Bar */}
              {totalMobileUsers > 0 && (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                  <Box
                    sx={{
                      height: 10,
                      borderRadius: '999px',
                      overflow: 'hidden',
                      display: 'flex',
                      bgcolor: isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0'
                    }}
                  >
                    {androidPct > 0 && (
                      <Box
                        sx={{
                          width: `${androidPct}%`,
                          bgcolor: '#10B981',
                          transition: 'width 0.4s ease'
                        }}
                      />
                    )}
                    {iosPct > 0 && (
                      <Box
                        sx={{
                          width: `${iosPct}%`,
                          bgcolor: isDark ? '#818CF8' : '#1E293B',
                          transition: 'width 0.4s ease'
                        }}
                      />
                    )}
                  </Box>
                </Box>
              )}

              {/* Platform Cards */}
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, minmax(0, 1fr))' },
                  gap: 2.5
                }}
              >
                {/* Android */}
                <Box
                  onClick={() => openModalOnTab(0)}
                  sx={{
                    p: 3,
                    borderRadius: '12px',
                    cursor: 'pointer',
                    bgcolor: isDark ? alpha('#10B981', 0.08) : '#F0FDF4',
                    border: '1px solid',
                    borderColor: isDark ? alpha('#10B981', 0.28) : alpha('#10B981', 0.25),
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 2,
                    transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                    '&:hover': {
                      transform: 'translateY(-2px)',
                      boxShadow: '0 6px 16px rgba(16, 185, 129, 0.14)'
                    }
                  }}
                >
                  <Box>
                    <Typography variant='caption' fontWeight={700} sx={{ color: isDark ? '#6EE7B7' : '#047857' }}>
                      Android Users
                    </Typography>
                    <Typography variant='h4' fontWeight={800} color='text.primary' lineHeight={1.2} sx={{ mt: 0.5 }}>
                      {androidCount}
                    </Typography>
                    <Typography variant='caption' color='text.secondary'>
                      {totalMobileUsers > 0 ? `${androidPct}% of app users` : 'Tap to inspect'}
                    </Typography>
                  </Box>
                  <Box
                    sx={{
                      width: 44,
                      height: 44,
                      borderRadius: '12px',
                      bgcolor: isDark ? alpha('#10B981', 0.22) : '#DCFCE7',
                      color: isDark ? '#6EE7B7' : '#059669',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}
                  >
                    <AndroidRoundedIcon />
                  </Box>
                </Box>

                {/* Apple iOS */}
                <Box
                  onClick={() => openModalOnTab(1)}
                  sx={{
                    p: 3,
                    borderRadius: '12px',
                    cursor: 'pointer',
                    bgcolor: isDark ? 'rgba(99, 102, 241, 0.08)' : '#F8FAFC',
                    border: '1px solid',
                    borderColor: isDark ? alpha('#818CF8', 0.28) : '#CBD5E1',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 2,
                    transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                    '&:hover': {
                      transform: 'translateY(-2px)',
                      boxShadow: '0 6px 16px rgba(15, 23, 42, 0.09)'
                    }
                  }}
                >
                  <Box>
                    <Typography variant='caption' fontWeight={700} sx={{ color: isDark ? '#A5B4FC' : '#334155' }}>
                      Apple (iOS) Users
                    </Typography>
                    <Typography variant='h4' fontWeight={800} color='text.primary' lineHeight={1.2} sx={{ mt: 0.5 }}>
                      {iosCount}
                    </Typography>
                    <Typography variant='caption' color='text.secondary'>
                      {totalMobileUsers > 0 ? `${iosPct}% of app users` : 'Tap to inspect'}
                    </Typography>
                  </Box>
                  <Box
                    sx={{
                      width: 44,
                      height: 44,
                      borderRadius: '12px',
                      bgcolor: isDark ? 'rgba(255,255,255,0.1)' : '#E2E8F0',
                      color: isDark ? '#FFFFFF' : '#0F172A',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}
                  >
                    <AppleIcon />
                  </Box>
                </Box>

                {/* Not Recorded / Web Only */}
                <Box
                  onClick={() => openModalOnTab(2)}
                  sx={{
                    p: 3,
                    borderRadius: '12px',
                    cursor: 'pointer',
                    bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#F5F6FA',
                    border: '1px solid',
                    borderColor: 'divider',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 2,
                    transition: 'transform 0.15s ease',
                    '&:hover': { transform: 'translateY(-2px)' }
                  }}
                >
                  <Box>
                    <Typography variant='caption' fontWeight={700} color='text.secondary'>
                      Web / Not Recorded
                    </Typography>
                    <Typography variant='h4' fontWeight={800} color='text.primary' lineHeight={1.2} sx={{ mt: 0.5 }}>
                      {notUsingAppCount}
                    </Typography>
                    <Typography variant='caption' color='text.secondary'>
                      No mobile session yet
                    </Typography>
                  </Box>
                  <Box
                    sx={{
                      width: 44,
                      height: 44,
                      borderRadius: '12px',
                      bgcolor: isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0',
                      color: 'text.secondary',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}
                  >
                    <PhoneIphoneRoundedIcon />
                  </Box>
                </Box>
              </Box>
            </>
          )}

          {backendPending && !loading && (
            <Typography variant='caption' sx={{ color: 'warning.main', fontWeight: 600 }}>
              Note: Live backend (`/auth/mobile-device-stats`) deploy/restart hone ke baad purane mobile app sessions (`okhttp` / `iOS`) bhi full counts me dikhenge.
            </Typography>
          )}
        </CardContent>
      </Card>

      {/* Users Breakdown Dialog */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth='sm' fullWidth>
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 1.5 }}>
          <Typography variant='h6' fontWeight={700}>
            Mobile App Users
          </Typography>
          <IconButton size='small' onClick={() => setDialogOpen(false)}>
            <CloseIcon fontSize='small' />
          </IconButton>
        </DialogTitle>

        <Box sx={{ px: 3, pb: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Tabs value={activeTab} onChange={(_, v) => setActiveTab(v)} variant='fullWidth'>
            <Tab label={`Android (${androidCount})`} sx={{ textTransform: 'none', fontWeight: 700 }} />
            <Tab label={`Apple iOS (${iosCount})`} sx={{ textTransform: 'none', fontWeight: 700 }} />
            <Tab label={`Not Recorded (${notUsingAppCount})`} sx={{ textTransform: 'none', fontWeight: 700 }} />
          </Tabs>

          <TextField
            size='small'
            fullWidth
            placeholder='Search employee name, code, location...'
            value={search}
            onChange={e => setSearch(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position='start'>
                  <SearchRoundedIcon fontSize='small' />
                </InputAdornment>
              )
            }}
          />
        </Box>

        <DialogContent dividers sx={{ p: 0, maxHeight: 420 }}>
          {filteredUsers.length === 0 ? (
            <Box sx={{ p: 4, textAlign: 'center' }}>
              <Typography variant='body2' color='text.secondary'>
                No employees found in this list
              </Typography>
            </Box>
          ) : (
            <List disablePadding>
              {filteredUsers.map((emp, idx) => (
                <React.Fragment key={emp._id}>
                  {idx > 0 && <Divider />}
                  <ListItem
                    onClick={() => {
                      setDialogOpen(false)
                      router.push(`/profile/${emp._id}`)
                    }}
                    sx={{
                      px: 3,
                      py: 2,
                      cursor: 'pointer',
                      '&:hover': { bgcolor: 'action.hover' }
                    }}
                  >
                    <ListItemAvatar>
                      <Avatar src={emp.image}>{getInitials(emp.first_name, emp.last_name)}</Avatar>
                    </ListItemAvatar>
                    <ListItemText
                      primary={
                        <Typography variant='subtitle2' fontWeight={700}>
                          {emp.first_name} {emp.last_name} {emp.code ? `(${emp.code})` : ''}
                        </Typography>
                      }
                      secondary={
                        <Typography variant='caption' color='text.secondary' display='block'>
                          {[emp.designation, emp.location].filter(Boolean).join(' · ') || emp.email}
                        </Typography>
                      }
                    />
                    <Box sx={{ textAlign: 'right', flexShrink: 0 }}>
                      {emp.app_version && (
                        <Chip label={`v${emp.app_version}`} size='small' sx={{ height: 20, fontSize: '0.66rem', mb: 0.5 }} />
                      )}
                      {emp.last_seen_at && (
                        <Typography variant='caption' color='text.secondary' display='block' sx={{ fontSize: '0.68rem' }}>
                          {formatLastSeen(emp.last_seen_at)}
                        </Typography>
                      )}
                    </Box>
                  </ListItem>
                </React.Fragment>
              ))}
            </List>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}

export default MobileDeviceStatsCard
