'use client'

import React, { useEffect, useState } from 'react'

import { useRouter } from 'next/navigation'

import { useDispatch } from 'react-redux'
import {
  Avatar,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  Grid,
  IconButton,
  TextField,
  Typography,
  alpha,
  useTheme
} from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import CalendarTodayIcon from '@mui/icons-material/CalendarToday'
import EventBusyIcon from '@mui/icons-material/EventBusy'
import EmailIcon from '@mui/icons-material/Email'
import PhoneIcon from '@mui/icons-material/Phone'
import LocationOnIcon from '@mui/icons-material/LocationOn'
import WorkOutlineIcon from '@mui/icons-material/WorkOutline'
import BadgeIcon from '@mui/icons-material/Badge'
import RestoreIcon from '@mui/icons-material/Restore'
import OpenInNewIcon from '@mui/icons-material/OpenInNew'
import SaveIcon from '@mui/icons-material/Save'
import AccessTimeIcon from '@mui/icons-material/AccessTime'
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined'
import { toast } from 'react-toastify'

import { updateDeletedEmployeeLeavingDate } from '@/redux/features/employees/employeesSlice'
import {
  calculateTenure,
  formatDisplayDate,
  getLeavingDateSource,
  resolveExEmployeeLeavingDate,
  toInputDate
} from '@/utility/exEmployeeDate'
import { hasExplicitAllow, hasExplicitDeny } from '@/utility/permissions'

interface ExEmployeeDetailsModalProps {
  open: boolean
  onClose: () => void
  record: any | null
  onRestore?: (deletedRecordId: string) => void
  userRole?: string | number
}

const getInitials = (first?: string, last?: string) => {
  const f = (first || '').trim().charAt(0)
  const l = (last || '').trim().charAt(0)

  return (f + l).toUpperCase() || 'EX'
}

const DateStatCard = ({
  icon,
  label,
  value,
  subLabel,
  accentColor
}: {
  icon: React.ReactNode
  label: string
  value: string
  subLabel?: string
  accentColor: string
}) => {
  const theme = useTheme()

  return (
    <Box
      sx={{
        height: '100%',
        p: 1.75,
        borderRadius: 2.5,
        bgcolor: alpha(accentColor, theme.palette.mode === 'dark' ? 0.14 : 0.06),
        border: '1px solid',
        borderColor: alpha(accentColor, theme.palette.mode === 'dark' ? 0.28 : 0.18),
        display: 'flex',
        flexDirection: 'column',
        gap: 0.75
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Box
          sx={{
            width: 28,
            height: 28,
            borderRadius: 1.5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            bgcolor: alpha(accentColor, theme.palette.mode === 'dark' ? 0.24 : 0.12),
            color: accentColor
          }}
        >
          {icon}
        </Box>
        <Typography variant='caption' color='text.secondary' fontWeight={600} sx={{ letterSpacing: 0.3 }}>
          {label}
        </Typography>
      </Box>
      <Typography variant='subtitle2' fontWeight={700} color='text.primary' sx={{ pl: 0.25 }}>
        {value}
      </Typography>
      {subLabel && (
        <Typography variant='caption' color='text.secondary' sx={{ pl: 0.25, mt: -0.5, fontSize: '0.68rem' }}>
          {subLabel}
        </Typography>
      )}
    </Box>
  )
}

const DetailTile = ({
  icon,
  label,
  value
}: {
  icon: React.ReactNode
  label: string
  value: React.ReactNode
}) => {
  const theme = useTheme()

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        p: 1.5,
        borderRadius: 2,
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: theme.palette.mode === 'dark' ? alpha('#fff', 0.02) : alpha('#000', 0.015),
        height: '100%',
        transition: 'border-color 0.2s ease',
        '&:hover': {
          borderColor: alpha(theme.palette.primary.main, 0.35)
        }
      }}
    >
      <Box
        sx={{
          width: 36,
          height: 36,
          borderRadius: 2,
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: alpha(theme.palette.primary.main, theme.palette.mode === 'dark' ? 0.16 : 0.08),
          color: 'primary.main'
        }}
      >
        {icon}
      </Box>
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography
          variant='caption'
          color='text.secondary'
          display='block'
          sx={{ fontWeight: 500, lineHeight: 1.2, mb: 0.25 }}
        >
          {label}
        </Typography>
        <Typography variant='body2' fontWeight={600} sx={{ wordBreak: 'break-word', lineHeight: 1.35 }}>
          {value || 'N/A'}
        </Typography>
      </Box>
    </Box>
  )
}

const ExEmployeeDetailsModal: React.FC<ExEmployeeDetailsModalProps> = ({
  open,
  onClose,
  record,
  onRestore,
  userRole
}) => {
  const router = useRouter()
  const dispatch = useDispatch()
  const theme = useTheme()
  const isDark = theme.palette.mode === 'dark'
  const emp = record?.employee_data || record || {}

  const explicitLeavingDate = String(emp.leaving_date || record?.leaving_date || '').trim()
  const resolvedLeavingRaw = resolveExEmployeeLeavingDate(record)
  const leavingSource = getLeavingDateSource(record)
  const initialLeavingDate = toInputDate(resolvedLeavingRaw)
  const [leavingDate, setLeavingDate] = useState(initialLeavingDate)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setLeavingDate(toInputDate(resolveExEmployeeLeavingDate(record)))
  }, [record])

  if (!record) return null

  const canEdit =
    !hasExplicitDeny('employees.edit') &&
    (hasExplicitAllow('employees.edit') || [1, 6].includes(Number(userRole)))
  const canRestore =
    !hasExplicitDeny('employees.restore') &&
    (hasExplicitAllow('employees.restore') || Number(userRole) === 1)
  const fullName = `${emp.first_name || ''} ${emp.last_name || ''}`.trim() || 'Ex-Employee'
  const designationDisplay = emp.designation_id?.title || emp.designation || 'N/A'
  const archivedAt = record?.deleted_at || record?.deletedAt || record?.createdAt || record?.created_at || ''
  const effectiveLeavingDate = leavingDate || resolvedLeavingRaw
  const isFromLastWorked = !explicitLeavingDate && leavingSource === 'last_worked'
  const isSaveDisabled = saving || !leavingDate || (!isFromLastWorked && leavingDate === initialLeavingDate)

  const handleSaveLeavingDate = async () => {
    if (!leavingDate) {
      toast.error('Please select a leaving date.')

      return
    }

    if (emp.joining_date) {
      const doj = new Date(emp.joining_date)
      const dol = new Date(leavingDate)

      doj.setHours(0, 0, 0, 0)
      dol.setHours(0, 0, 0, 0)

      if (!Number.isNaN(doj.getTime()) && dol < doj) {
        toast.error('Date of leaving cannot be earlier than joining date.')

        return
      }
    }

    if (!record._id) {
      toast.error('Ex-employee record ID not found.')

      return
    }

    setSaving(true)

    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
      const user = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('user') || '{}') : {}

      const response = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/employees/deleted/${record._id}/leaving-date`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token} ${user?.company_id || ''}` } : {})
        },
        body: JSON.stringify({ leaving_date: leavingDate })
      })

      const data = await response.json().catch(() => ({}))

      if (!response.ok || data?.error) {
        toast.error(data?.error || data?.message || 'Failed to update leaving date.')

        return
      }

      dispatch(updateDeletedEmployeeLeavingDate({ id: record._id || emp._id, leaving_date: leavingDate }))
      toast.success('Date of leaving updated successfully.')
    } catch (error) {
      console.error('Error updating leaving date:', error)
      toast.error('Error updating date of leaving. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth='sm'
      PaperProps={{
        sx: {
          borderRadius: 3.5,
          overflow: 'hidden',
          boxShadow: isDark
            ? '0 24px 60px rgba(0, 0, 0, 0.55)'
            : '0 24px 60px rgba(15, 23, 42, 0.18)'
        }
      }}
    >
      {/* Hero Banner */}
      <Box
        sx={{
          position: 'relative',
          px: 3,
          pt: 2.5,
          pb: 5.5,
          background: isDark
            ? `linear-gradient(135deg, ${alpha(theme.palette.error.dark, 0.55)} 0%, ${alpha('#1e293b', 0.95)} 100%)`
            : `linear-gradient(135deg, ${alpha(theme.palette.error.main, 0.12)} 0%, ${alpha(theme.palette.warning.light, 0.14)} 100%)`,
          borderBottom: '1px solid',
          borderColor: alpha(theme.palette.error.main, isDark ? 0.25 : 0.14)
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Chip
            label='EX-EMPLOYEE RECORD'
            size='small'
            sx={{
              fontWeight: 700,
              fontSize: '0.68rem',
              letterSpacing: 0.6,
              bgcolor: alpha(theme.palette.error.main, isDark ? 0.28 : 0.12),
              color: isDark ? theme.palette.error.light : theme.palette.error.dark,
              border: '1px solid',
              borderColor: alpha(theme.palette.error.main, 0.25)
            }}
          />
          <IconButton
            onClick={onClose}
            size='small'
            aria-label='close'
            sx={{
              bgcolor: alpha(theme.palette.background.paper, isDark ? 0.25 : 0.75),
              '&:hover': { bgcolor: theme.palette.background.paper }
            }}
          >
            <CloseIcon fontSize='small' />
          </IconButton>
        </Box>
      </Box>

      <DialogContent sx={{ px: 3, pt: 0, pb: 3 }}>
        {/* Overlapping Profile Header */}
        <Box
          sx={{
            display: 'flex',
            alignItems: { xs: 'flex-start', sm: 'flex-end' },
            flexDirection: { xs: 'column', sm: 'row' },
            gap: 2,
            mt: -4.5,
            mb: 3
          }}
        >
          <Avatar
            src={emp.image}
            alt={fullName}
            sx={{
              width: 84,
              height: 84,
              fontSize: '1.75rem',
              fontWeight: 700,
              bgcolor: isDark ? '#334155' : '#fee2e2',
              color: isDark ? '#f8fafc' : theme.palette.error.dark,
              border: `4px solid ${theme.palette.background.paper}`,
              boxShadow: '0 8px 24px rgba(0,0,0,0.16)'
            }}
          >
            {getInitials(emp.first_name, emp.last_name)}
          </Avatar>
          <Box sx={{ minWidth: 0, flex: 1, pb: 0.25 }}>
            <Typography variant='h5' fontWeight={700} sx={{ lineHeight: 1.2 }}>
              {fullName}
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.75, flexWrap: 'wrap' }}>
              <Chip
                icon={<WorkOutlineIcon sx={{ fontSize: '14px !important' }} />}
                label={designationDisplay}
                size='small'
                variant='outlined'
                sx={{ fontWeight: 600, fontSize: '0.74rem' }}
              />
              {emp.code && (
                <Chip
                  label={`Code: ${emp.code}`}
                  size='small'
                  sx={{
                    fontWeight: 600,
                    fontSize: '0.74rem',
                    bgcolor: alpha(theme.palette.text.primary, 0.06)
                  }}
                />
              )}
            </Box>
          </Box>
        </Box>

        {/* Key Employment Timeline */}
        <Grid container spacing={1.5} sx={{ mb: 2 }}>
          <Grid item xs={12} sm={4}>
            <DateStatCard
              icon={<CalendarTodayIcon sx={{ fontSize: 16 }} />}
              label='JOINED'
              value={formatDisplayDate(emp.joining_date)}
              accentColor={theme.palette.primary.main}
            />
          </Grid>
          <Grid item xs={12} sm={4}>
            <DateStatCard
              icon={<EventBusyIcon sx={{ fontSize: 16 }} />}
              label={isFromLastWorked ? 'LAST WORKED' : 'LEFT ON'}
              value={formatDisplayDate(effectiveLeavingDate)}
              subLabel={isFromLastWorked ? 'From last punch/attendance' : undefined}
              accentColor={isFromLastWorked ? theme.palette.warning.main : theme.palette.error.main}
            />
          </Grid>
          <Grid item xs={12} sm={4}>
            <DateStatCard
              icon={<AccessTimeIcon sx={{ fontSize: 16 }} />}
              label='TENURE'
              value={calculateTenure(emp.joining_date, effectiveLeavingDate)}
              accentColor={theme.palette.info.main}
            />
          </Grid>
        </Grid>

        {/* Update Date of Leaving Panel */}
        {canEdit && (
          <Box
            sx={{
              p: 2,
              mb: 2.5,
              borderRadius: 2.5,
              border: '1px solid',
              borderColor: alpha(theme.palette.primary.main, isDark ? 0.3 : 0.18),
              bgcolor: alpha(theme.palette.primary.main, isDark ? 0.08 : 0.03)
            }}
          >
            <Box
              sx={{
                display: 'flex',
                alignItems: { xs: 'stretch', sm: 'center' },
                flexDirection: { xs: 'column', sm: 'row' },
                gap: 1.5
              }}
            >
              <TextField
                label='Update Date of Leaving'
                type='date'
                size='small'
                value={leavingDate}
                onChange={e => setLeavingDate(e.target.value)}
                InputLabelProps={{ shrink: true }}
                sx={{ flex: 1, minWidth: 190 }}
              />
              <Button
                variant='contained'
                size='medium'
                startIcon={<SaveIcon />}
                onClick={handleSaveLeavingDate}
                disabled={isSaveDisabled}
                sx={{ borderRadius: 2, px: 2.5, textTransform: 'none', fontWeight: 600, whiteSpace: 'nowrap' }}
              >
                {saving ? 'Saving...' : 'Save Date'}
              </Button>
            </Box>
            {archivedAt && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mt: 1 }}>
                <InfoOutlinedIcon sx={{ fontSize: 14, color: 'text.secondary' }} />
                <Typography variant='caption' color='text.secondary'>
                  ID deleted on <strong>{formatDisplayDate(archivedAt)}</strong>
                  {isFromLastWorked ? ' • Showing actual last punch/attendance date above.' : '.'}
                </Typography>
              </Box>
            )}
          </Box>
        )}

        {/* Section Label */}
        <Typography
          variant='overline'
          color='text.secondary'
          sx={{ display: 'block', fontWeight: 700, letterSpacing: 1, mb: 1.25 }}
        >
          Contact & Personal Information
        </Typography>

        <Grid container spacing={1.5}>
          <Grid item xs={12} sm={6}>
            <DetailTile icon={<EmailIcon fontSize='small' />} label='Personal Email' value={emp.email} />
          </Grid>
          <Grid item xs={12} sm={6}>
            <DetailTile icon={<EmailIcon fontSize='small' />} label='Work Email' value={emp.work_email} />
          </Grid>
          <Grid item xs={12} sm={6}>
            <DetailTile icon={<PhoneIcon fontSize='small' />} label='Contact Number' value={emp.contact} />
          </Grid>
          <Grid item xs={12} sm={6}>
            <DetailTile icon={<LocationOnIcon fontSize='small' />} label='Location' value={emp.location} />
          </Grid>
          <Grid item xs={12} sm={6}>
            <DetailTile icon={<WorkOutlineIcon fontSize='small' />} label='Designation' value={designationDisplay} />
          </Grid>
          <Grid item xs={12} sm={6}>
            <DetailTile
              icon={<BadgeIcon fontSize='small' />}
              label='Date of Birth'
              value={formatDisplayDate(emp.dob)}
            />
          </Grid>
        </Grid>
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
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          {emp._id && (
            <Button
              variant='outlined'
              startIcon={<OpenInNewIcon />}
              onClick={() => {
                onClose()
                router.push(`/profile/${emp._id}`)
              }}
              sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
            >
              Full Profile
            </Button>
          )}
          {canRestore && onRestore && record._id && (
            <Button
              variant='outlined'
              color='success'
              startIcon={<RestoreIcon />}
              onClick={() => {
                onClose()
                onRestore(record._id)
              }}
              sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
            >
              Restore
            </Button>
          )}
        </Box>
        <Button onClick={onClose} color='inherit' sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default ExEmployeeDetailsModal
