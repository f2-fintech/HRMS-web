'use client'

import { useState, useEffect, useCallback } from 'react'

import { useRouter } from 'next/navigation'

import dayjs from 'dayjs'
import {
  Avatar,
  Badge,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  IconButton,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Menu,
  Tab,
  Tabs,
  Typography,
  alpha,
  useTheme
} from '@mui/material'

const API_BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:5500'
const ANNOUNCEMENT_EXPIRY_DAYS = 7
const UPCOMING_EVENT_DAYS = 7

interface NotificationData {
  birthdays: any[]
  anniversaries: any[]
  payments: any[]
  feeds: any[]
}

const isWithinAnnouncementWindow = (dateVal: any) => {
  if (!dateVal) return false
  const parsed = dayjs(dateVal)

  if (!parsed.isValid()) return false
  const daysOld = dayjs().startOf('day').diff(parsed.startOf('day'), 'day')

  return daysOld >= 0 && daysOld < ANNOUNCEMENT_EXPIRY_DAYS
}

const formatNotifDate = (dateVal: any) => {
  if (!dateVal) return ''
  const parsed = dayjs(dateVal)

  return parsed.isValid() ? parsed.format('D MMM YYYY') : ''
}

const getNextAnnualDate = (dateStr: string) => {
  if (!dateStr) return null
  const today = dayjs().startOf('day')
  const base = dayjs(dateStr).startOf('day')

  if (!base.isValid()) return null

  let next = base.year(today.year())

  if (next.isBefore(today, 'day')) {
    next = next.add(1, 'year')
  }

  return next
}

export default function NotificationDropdown() {
  const theme = useTheme()
  const isDark = theme.palette.mode === 'dark'
  const router = useRouter()

  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null)
  const [tabIndex, setTabIndex] = useState(0)

  const [notifications, setNotifications] = useState<NotificationData>({
    birthdays: [],
    anniversaries: [],
    payments: [],
    feeds: []
  })

  const [selectedAnnouncement, setSelectedAnnouncement] = useState<any>(null)
  const [unreadCount, setUnreadCount] = useState(0)

  const getContext = () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') || '' : ''
    const user = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('user') || '{}') : {}
    const companyId = (typeof window !== 'undefined' ? localStorage.getItem('company_id') : '') || user?.company_id || ''

    return { token, companyId }
  }

  const fetchNotifications = useCallback(async () => {
    try {
      const { token, companyId } = getContext()

      if (!token) return

      const bearerHeaders: HeadersInit = {
        Authorization: `Bearer ${token}`,
        ...(companyId ? { 'x-company-id': companyId } : {})
      }

      const companyBearerHeaders: HeadersInit = {
        Authorization: `Bearer ${token} ${companyId}`,
        'Content-Type': 'application/json'
      }

      const [notifRes, feedsRes, bdayRes, annivRes] = await Promise.allSettled([
        fetch(`${API_BASE_URL}/notifications`, { headers: bearerHeaders, cache: 'no-store' }),
        fetch(`${API_BASE_URL}/feeds/my-feeds`, { headers: bearerHeaders, cache: 'no-store' }),
        fetch(`${API_BASE_URL}/employees/upcoming-birthdays?days=${UPCOMING_EVENT_DAYS}`, {
          headers: companyBearerHeaders,
          cache: 'no-store'
        }),
        fetch(`${API_BASE_URL}/employees/work-anniversaries?days=${UPCOMING_EVENT_DAYS}`, {
          headers: companyBearerHeaders,
          cache: 'no-store'
        })
      ])

      let baseNotif: any = {}

      if (notifRes.status === 'fulfilled' && notifRes.value.ok) {
        baseNotif = await notifRes.value.json().catch(() => ({}))
      } else if (companyId) {
        const retryRes = await fetch(`${API_BASE_URL}/notifications`, {
          headers: companyBearerHeaders,
          cache: 'no-store'
        }).catch(() => null)

        if (retryRes?.ok) {
          baseNotif = await retryRes.json().catch(() => ({}))
        }
      }

      const rawApiFeeds: any[] = Array.isArray(baseNotif?.feeds) ? baseNotif.feeds : []
      let fallbackFeeds: any[] = []

      if (!rawApiFeeds.length && feedsRes.status === 'fulfilled' && feedsRes.value.ok) {
        const fj = await feedsRes.value.json().catch(() => [])

        fallbackFeeds = Array.isArray(fj) ? fj : fj?.data || []
      }

      // Filter announcements so any older than 7 days are automatically removed
      const activeFeeds = (rawApiFeeds.length ? rawApiFeeds : fallbackFeeds)
        .filter((f: any) => isWithinAnnouncementWindow(f?.date || f?.createdAt || f?.updatedAt))
        .sort((a: any, b: any) => {
          const da = dayjs(a?.date || a?.createdAt).valueOf() || 0
          const db = dayjs(b?.date || b?.createdAt).valueOf() || 0

          return db - da
        })

      const apiBirthdays: any[] = Array.isArray(baseNotif?.birthdays) ? baseNotif.birthdays : []
      let finalBirthdays = apiBirthdays

      if (!finalBirthdays.length && bdayRes.status === 'fulfilled' && bdayRes.value.ok) {
        const bJson = await bdayRes.value.json().catch(() => [])
        const bList = Array.isArray(bJson) ? bJson : bJson?.data || []
        const today = dayjs().startOf('day')

        finalBirthdays = bList
          .map((emp: any) => {
            const nextDate = getNextAnnualDate(emp?.dob)
            const diffDays = nextDate ? nextDate.diff(today, 'day') : 999
            const fullName = `${emp?.first_name || ''} ${emp?.last_name || ''}`.trim() || 'Team Member'

            return {
              employeeId: emp?._id,
              image: emp?.image,
              message:
                diffDays === 0
                  ? `Happy Birthday to ${fullName} today!`
                  : diffDays === 1
                    ? `${fullName}'s birthday is tomorrow`
                    : `${fullName}'s birthday is in ${diffDays} days`,
              date: nextDate ? nextDate.toISOString() : emp?.dob,
              isToday: diffDays === 0,
              diffDays
            }
          })
          .filter((b: any) => b.diffDays >= 0 && b.diffDays <= UPCOMING_EVENT_DAYS)
          .sort((a: any, b: any) => a.diffDays - b.diffDays)
      }

      const apiAnniversaries: any[] = Array.isArray(baseNotif?.anniversaries) ? baseNotif.anniversaries : []
      let finalAnniversaries = apiAnniversaries

      if (!finalAnniversaries.length && annivRes.status === 'fulfilled' && annivRes.value.ok) {
        const aJson = await annivRes.value.json().catch(() => [])
        const aList = Array.isArray(aJson) ? aJson : aJson?.data || []
        const today = dayjs().startOf('day')

        finalAnniversaries = aList
          .map((emp: any) => {
            const joinDate = dayjs(emp?.joining_date).startOf('day')
            const nextDate = getNextAnnualDate(emp?.joining_date)
            const diffDays = nextDate ? nextDate.diff(today, 'day') : 999
            const years = nextDate && joinDate.isValid() ? nextDate.year() - joinDate.year() : 0
            const fullName = `${emp?.first_name || ''} ${emp?.last_name || ''}`.trim() || 'Team Member'

            if (years < 1) return null

            return {
              employeeId: emp?._id,
              image: emp?.image,
              message:
                diffDays === 0
                  ? `${fullName} completes ${years} ${years === 1 ? 'year' : 'years'} today!`
                  : diffDays === 1
                    ? `${fullName} completes ${years} ${years === 1 ? 'year' : 'years'} tomorrow`
                    : `${fullName} completes ${years} ${years === 1 ? 'year' : 'years'} in ${diffDays} days`,
              date: nextDate ? nextDate.toISOString() : emp?.joining_date,
              isToday: diffDays === 0,
              diffDays
            }
          })
          .filter((a: any) => a && a.diffDays >= 0 && a.diffDays <= UPCOMING_EVENT_DAYS)
          .sort((a: any, b: any) => a.diffDays - b.diffDays)
      }

      const safeData: NotificationData = {
        birthdays: finalBirthdays,
        anniversaries: finalAnniversaries,
        payments: Array.isArray(baseNotif?.payments) ? baseNotif.payments : [],
        feeds: activeFeeds
      }

      setNotifications(safeData)

      const tCount =
        safeData.birthdays.length +
        safeData.anniversaries.length +
        safeData.payments.length +
        safeData.feeds.length

      const signature = JSON.stringify({
        feeds: safeData.feeds.map(f => f?._id || `${f?.title}-${f?.date || f?.createdAt}`),
        birthdays: safeData.birthdays.map(b => b?.employeeId || b?.message),
        anniversaries: safeData.anniversaries.map(a => a?.employeeId || a?.message),
        payments: safeData.payments.map(p => p?.message)
      })

      const lastSeenStr = localStorage.getItem('lastSeenNotifications')

      if (tCount > 0 && lastSeenStr !== signature) {
        setUnreadCount(tCount)
      } else {
        setUnreadCount(0)
      }
    } catch (e) {
      console.error('Failed to fetch notifications', e)
    }
  }, [])

  useEffect(() => {
    fetchNotifications()
    const interval = setInterval(fetchNotifications, 30 * 60 * 1000)

    return () => clearInterval(interval)
  }, [fetchNotifications])

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget)
    setUnreadCount(0)

    const signature = JSON.stringify({
      feeds: notifications.feeds.map(f => f?._id || `${f?.title}-${f?.date || f?.createdAt}`),
      birthdays: notifications.birthdays.map(b => b?.employeeId || b?.message),
      anniversaries: notifications.anniversaries.map(a => a?.employeeId || a?.message),
      payments: notifications.payments.map(p => p?.message)
    })

    localStorage.setItem('lastSeenNotifications', signature)
  }

  const handleClose = () => {
    setAnchorEl(null)
  }

  const totalCount =
    notifications.birthdays.length +
    notifications.anniversaries.length +
    notifications.payments.length +
    notifications.feeds.length

  const hasPayments = notifications.payments.length > 0
  const activeTabIndex = !hasPayments && tabIndex === 3 ? 0 : tabIndex

  return (
    <>
      <IconButton color='inherit' onClick={handleClick}>
        <Badge badgeContent={unreadCount} color='error'>
          <i className='ri-notification-3-line' style={{ fontSize: 22 }} />
        </Badge>
      </IconButton>

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleClose}
        PaperProps={{
          sx: {
            width: 400,
            maxWidth: '94vw',
            maxHeight: 520,
            mt: 1.5,
            borderRadius: '14px',
            border: '1px solid',
            borderColor: 'divider'
          }
        }}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
      >
        <Box sx={{ px: 2.5, py: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
          <Typography variant='subtitle1' fontWeight={700}>
            Notifications
          </Typography>
          <Chip
            label={`${totalCount} Total`}
            size='small'
            sx={{
              height: 22,
              fontSize: '0.7rem',
              fontWeight: 700,
              bgcolor: isDark ? alpha('#6366F1', 0.2) : '#EEF2FF',
              color: isDark ? '#A5B4FC' : '#3B2FD9'
            }}
          />
        </Box>
        <Divider />

        <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tabs value={activeTabIndex} onChange={(_, v) => setTabIndex(v)} variant='scrollable' scrollButtons='auto'>
            <Tab label={`Announcements (${notifications.feeds.length})`} sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.78rem' }} />
            <Tab label={`Birthdays (${notifications.birthdays.length})`} sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.78rem' }} />
            <Tab label={`Anniversaries (${notifications.anniversaries.length})`} sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.78rem' }} />
            {hasPayments && (
              <Tab label={`Payments (${notifications.payments.length})`} sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.78rem' }} />
            )}
          </Tabs>
        </Box>

        <List sx={{ p: 0, maxHeight: 350, overflowY: 'auto' }}>
          {activeTabIndex === 0 &&
            (notifications.feeds.length === 0 ? (
              <Box sx={{ p: 4, textAlign: 'center', color: 'text.secondary' }}>
                <Typography variant='body2'>No active announcements in the last 7 days</Typography>
              </Box>
            ) : (
              notifications.feeds.map((f, i) => (
                <ListItem
                  key={f?._id || i}
                  divider
                  onClick={() => setSelectedAnnouncement(f)}
                  sx={{
                    cursor: 'pointer',
                    gap: 1,
                    '&:hover': { bgcolor: 'action.hover' }
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 34, fontSize: 18 }}>📢</ListItemIcon>
                  <ListItemText
                    primary={f?.title || 'Announcement'}
                    secondary={formatNotifDate(f?.date || f?.createdAt)}
                    primaryTypographyProps={{ fontSize: 13.5, fontWeight: 600 }}
                    secondaryTypographyProps={{ fontSize: 11.5 }}
                  />
                  <Button size='small' variant='text' color='primary' sx={{ textTransform: 'none', fontWeight: 600 }}>
                    View
                  </Button>
                </ListItem>
              ))
            ))}

          {activeTabIndex === 1 &&
            (notifications.birthdays.length === 0 ? (
              <Box sx={{ p: 4, textAlign: 'center', color: 'text.secondary' }}>
                <Typography variant='body2'>No upcoming birthdays in the next 7 days</Typography>
              </Box>
            ) : (
              notifications.birthdays.map((b, i) => (
                <ListItem
                  key={b?.employeeId || i}
                  divider
                  onClick={() => {
                    if (b?.employeeId) {
                      handleClose()
                      router.push(`/profile/${b.employeeId}`)
                    }
                  }}
                  sx={{
                    cursor: b?.employeeId ? 'pointer' : 'default',
                    bgcolor: b?.isToday ? (isDark ? alpha('#EC4899', 0.08) : '#FFF5F8') : 'transparent',
                    '&:hover': b?.employeeId ? { bgcolor: 'action.hover' } : undefined
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 40 }}>
                    {b?.image ? (
                      <Avatar src={b.image} sx={{ width: 30, height: 30 }} />
                    ) : (
                      <Box component='span' sx={{ fontSize: 20 }}>
                        🎂
                      </Box>
                    )}
                  </ListItemIcon>
                  <ListItemText
                    primary={b?.message}
                    secondary={formatNotifDate(b?.date)}
                    primaryTypographyProps={{ fontSize: 13.5, fontWeight: b?.isToday ? 700 : 500 }}
                    secondaryTypographyProps={{ fontSize: 11.5 }}
                  />
                </ListItem>
              ))
            ))}

          {activeTabIndex === 2 &&
            (notifications.anniversaries.length === 0 ? (
              <Box sx={{ p: 4, textAlign: 'center', color: 'text.secondary' }}>
                <Typography variant='body2'>No upcoming work anniversaries in the next 7 days</Typography>
              </Box>
            ) : (
              notifications.anniversaries.map((a, i) => (
                <ListItem
                  key={a?.employeeId || i}
                  divider
                  onClick={() => {
                    if (a?.employeeId) {
                      handleClose()
                      router.push(`/profile/${a.employeeId}`)
                    }
                  }}
                  sx={{
                    cursor: a?.employeeId ? 'pointer' : 'default',
                    bgcolor: a?.isToday ? (isDark ? alpha('#38BDF8', 0.08) : '#F0F9FF') : 'transparent',
                    '&:hover': a?.employeeId ? { bgcolor: 'action.hover' } : undefined
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 40 }}>
                    {a?.image ? (
                      <Avatar src={a.image} sx={{ width: 30, height: 30 }} />
                    ) : (
                      <Box component='span' sx={{ fontSize: 20 }}>
                        🎉
                      </Box>
                    )}
                  </ListItemIcon>
                  <ListItemText
                    primary={a?.message}
                    secondary={formatNotifDate(a?.date)}
                    primaryTypographyProps={{ fontSize: 13.5, fontWeight: a?.isToday ? 700 : 500 }}
                    secondaryTypographyProps={{ fontSize: 11.5 }}
                  />
                </ListItem>
              ))
            ))}

          {activeTabIndex === 3 &&
            notifications.payments.map((p, i) => (
              <ListItem key={i} divider>
                <ListItemIcon sx={{ minWidth: 36, fontSize: 20 }}>{p?.type === 'delayed' ? '⚠️' : 'ℹ️'}</ListItemIcon>
                <ListItemText
                  primary={p?.message}
                  primaryTypographyProps={{
                    fontSize: 13.5,
                    color: p?.type === 'delayed' ? 'error.main' : 'warning.main'
                  }}
                />
              </ListItem>
            ))}
        </List>
      </Menu>

      <Dialog open={Boolean(selectedAnnouncement)} onClose={() => setSelectedAnnouncement(null)} maxWidth='sm' fullWidth>
        <DialogTitle>{selectedAnnouncement?.title || 'Announcement'}</DialogTitle>
        <DialogContent dividers>
          <DialogContentText sx={{ whiteSpace: 'pre-wrap' }}>
            {selectedAnnouncement?.message || selectedAnnouncement?.description || 'No description provided.'}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSelectedAnnouncement(null)}>Close</Button>
        </DialogActions>
      </Dialog>
    </>
  )
}
