import React, { useState, useEffect } from 'react'

import { useRouter } from 'next/navigation'

import {
  Card,

  CardContent,
  Box,
  IconButton,
  Menu,
  MenuItem,
  Avatar,
  Typography,
  Chip,
  styled,
  Tooltip
} from '@mui/material'
import MoreVertIcon from '@mui/icons-material/MoreVert'
import PermIdentityIcon from '@mui/icons-material/PermIdentity'
import EditIcon from '@mui/icons-material/Edit'
import DeleteIcon from '@mui/icons-material/Delete'
import EmailIcon from '@mui/icons-material/Email'
import RestoreIcon from '@mui/icons-material/Restore';
import LocationOnIcon from '@mui/icons-material/LocationOn'
import VisibilityIcon from '@mui/icons-material/Visibility'
import EventBusyIcon from '@mui/icons-material/EventBusy'
import CalendarTodayIcon from '@mui/icons-material/CalendarToday'

import Loader from '../loader/loader'
import { useSettings } from '@core/hooks/useSettings'
import { calculateTenure, formatDisplayDate, resolveExEmployeeLeavingDate } from '@/utility/exEmployeeDate'
import type { LeavingDateSource } from '@/utility/exEmployeeDate'
import { hasExplicitAllow, hasExplicitDeny, syncMyPermissions } from '@/utility/permissions'
import 'react-toastify/dist/ReactToastify.css'

const StyledCard = styled(Card)(({ theme, mode }) => ({
  height: '100%',
  borderRadius: '16px',
  boxShadow: '0 4px 20px 0 rgba(0,0,0,0.12)',
  transition: 'transform 0.3s ease-in-out, box-shadow 0.3s ease-in-out',
  background: mode === 'dark' ? '#444' : '#fff',
  position: 'relative',
  isolation: 'isolate',
  '&:hover': {
    transform: 'translateY(-5px)',

    boxShadow: '0 12px 30px 0 rgba(0,0,0,0.16)',
    cursor: 'pointer'
  }
}))

const StyledAvatar = styled(Avatar)(({ theme, mode }) => ({
  width: 100,
  height: 100,
  margin: '0 auto',
  border: `4px solid ${mode === 'dark' ? theme.palette.background.paper : theme.palette.background.default}`,
  boxShadow: '0 2px 10px 0 rgba(0,0,0,0.12)'
}))

const StyledChip = styled(Chip)(({ theme }) => ({
  fontWeight: 'bold',
  textTransform: 'uppercase',
  margin: theme.spacing(2, 0)
}))

const EmailContainer = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  borderRadius: theme.shape.borderRadius,
  wordBreak: 'break-all'
}))

const EmailTypography = styled(Typography)(({ theme, mode }) => ({
  fontSize: '0.875rem',
  textAlign: 'center',
  color: mode === 'dark' ? theme.palette.text.primary : theme.palette.text.secondary,
  backgroundColor: mode === 'dark' ? theme.palette.grey[800] : theme.palette.grey[200],
  padding: theme.spacing(0.5),
  borderRadius: theme.shape.borderRadius,
  wordBreak: 'break-all',
  '&:hover': {
    color: theme.palette.primary.main
  }
}))

const EmployeeCard = ({
  employee,
  id,
  status,
  handleEditEmployeeClick,
  handleDelete,
  capitalizeWords,
  deletedEmployee,
  onViewDetails,
  leavingDate,
  leavingDateSource
}: {
  employee: any
  id: string
  status?: any
  handleEditEmployeeClick: (id: any) => void
  handleDelete: (id: string) => void
  capitalizeWords: (name: string) => string
  deletedEmployee?: boolean
  onViewDetails?: () => void
  leavingDate?: string
  leavingDateSource?: LeavingDateSource
}) => {
  const [anchorEl, setAnchorEl] = useState(null)
  const [userRole, setUserRole] = useState('')
  const [currentUserObj, setCurrentUserObj] = useState<any>({})
  const [loading, setLoading] = useState(false)
  const router = useRouter();
  const editRoles = [1, 6];
  const deleteRoles = [1];

  const { settings } = useSettings()

  const canEditEmployee =
    !hasExplicitDeny('employees.edit', currentUserObj) &&
    (hasExplicitAllow('employees.edit', currentUserObj) || editRoles.includes(Number(userRole)));
  const canDeleteEmployee =
    !hasExplicitDeny('employees.delete', currentUserObj) &&
    (hasExplicitAllow('employees.delete', currentUserObj) || deleteRoles.includes(Number(userRole)));
  const canRestoreEmployee =
    !hasExplicitDeny('employees.restore', currentUserObj) &&
    (hasExplicitAllow('employees.restore', currentUserObj) || deleteRoles.includes(Number(userRole)));

  // 1. Get Designation (Checks nested object first for new data, falls back to old string)
  const designationDisplay = employee.designation_id?.title || employee.designation || 'N/A';

  const handleMenuOpen = event => {
    event.stopPropagation()
    setAnchorEl(event.currentTarget)
  }

  const handleMenuClose = () => {
    setAnchorEl(null)
  }

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user') || '{}')
    setCurrentUserObj(user)
    if (userRole === '') setUserRole(user.role)
    syncMyPermissions().then(perms => {
      if (perms) {
        const refreshed = JSON.parse(localStorage.getItem('user') || '{}')
        setCurrentUserObj(refreshed)
        if (refreshed?.role !== undefined) setUserRole(refreshed.role)
      }
    })
  }, [userRole])

  const getEmployeeStatusColor = status => {
    switch (status) {
      case 'pending':
        return 'warning'
      case 'inactive':
        return 'error'
      default:
        return 'success'
    }
  }

  const getAttendanceDotColor = status => {

    switch (status) {

      case 'PRESENT':
        return '#22c55e'

      case 'LEAVE':
        return '#ef4444'

      case 'HALF_DAY':
        return '#facc15'

      case 'COMPLETED':
        return '#3b82f6'

      case 'BREAK':
        return '#a855f7'

      case 'FIELD':
        return '#f97316'

      default:
        return '#d1d5db'
    }
  }
  const getAttendanceTooltip = status => {

    switch (status) {

      case 'PRESENT':
        return 'Active'

      case 'LEAVE':
        return 'On Leave'

      case 'HALF_DAY':
        return 'Half Day'

      case 'COMPLETED':
        return 'Completed day'

      case 'BREAK':
        return 'On Break'

      case 'FIELD':
        return 'On Field'

      default:
        return 'No Information'
    }
  }


  const isOnField = ['FIELD', 'ON_FIELD', 'On Field'].includes(status)

  const handleCardClick = () => {
    if (deletedEmployee && onViewDetails) {
      onViewDetails()
      return
    }
    setLoading(true)
    setTimeout(() => {
      router.push(`/profile/${deletedEmployee ? employee._id : id}`)
    }, 500)
  }

  const handleProfileClick = () => {
    setLoading(true)
    setTimeout(() => {
      router.push(`/profile/${deletedEmployee ? employee._id : id}`)
    }, 500)
  }

  const resolvedLeavingDate = leavingDate !== undefined ? leavingDate : resolveExEmployeeLeavingDate(employee)
  const isLastWorkedDate = leavingDateSource === 'last_worked'

  const handleEmailClick = e => {
    e.stopPropagation()
    window.location.href = `mailto:${employee.email}`
  }

  return (
    <StyledCard
      mode={settings.mode}
      sx={{
        position: 'relative',
        overflow: 'hidden',
        border: deletedEmployee
          ? settings.mode === 'dark'
            ? '1px solid rgba(248, 113, 113, 0.25)'
            : '1px solid rgba(211, 47, 47, 0.16)'
          : undefined,
        background: deletedEmployee
          ? settings.mode === 'dark'
            ? '#2d2f36'
            : '#fff'
          : undefined
      }}
      onClick={deletedEmployee && onViewDetails ? onViewDetails : undefined}
    >
      {deletedEmployee && (
        <Box
          sx={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: 4,
            background: 'linear-gradient(90deg, #ef4444 0%, #f97316 100%)'
          }}
        />
      )}
      {loading ? (
        <Box display='flex' justifyContent='center' alignItems='center' height='100%'>
          <Loader />
        </Box>
      ) : (
        <CardContent sx={deletedEmployee ? { display: 'flex', flexDirection: 'column', height: '100%', pt: 2.5 } : undefined}>
          <Box display='flex' justifyContent={deletedEmployee ? 'space-between' : 'flex-end'} alignItems='center'>
            {deletedEmployee && (
              <Chip
                label='Ex-Employee'
                size='small'
                sx={{
                  height: 22,
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  letterSpacing: 0.4,
                  textTransform: 'uppercase',
                  bgcolor: settings.mode === 'dark' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(239, 68, 68, 0.1)',
                  color: settings.mode === 'dark' ? '#fca5a5' : '#dc2626',
                  border: '1px solid',
                  borderColor: settings.mode === 'dark' ? 'rgba(248, 113, 113, 0.3)' : 'rgba(239, 68, 68, 0.22)'
                }}
              />
            )}
            <IconButton
              size='small'
              style={{ color: deletedEmployee ? (settings.mode === 'dark' ? '#cbd5e1' : '#64748b') : settings.mode === 'dark' ? 'white' : 'blue' }}
              aria-label='settings'
              onClick={handleMenuOpen}
            >
              <MoreVertIcon />
            </IconButton>
            <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={handleMenuClose}>
              {/* Edit */}
              {canEditEmployee && !deletedEmployee && (
                <MenuItem
                  onClick={e => {
                    e.stopPropagation()
                    handleMenuClose()
                    handleEditEmployeeClick(deletedEmployee ? employee._id : id)
                  }}
                >
                  <EditIcon fontSize='small' style={{ marginRight: 8 }} />
                  Edit
                </MenuItem>
              )}

              {/* Delete / Restore */}
              {(deletedEmployee ? canRestoreEmployee : canDeleteEmployee) && (
                <MenuItem
                  onClick={e => {
                    e.stopPropagation()
                    handleMenuClose()
                    handleDelete(id)
                  }}
                >
                  {deletedEmployee ? (
                    <RestoreIcon fontSize='small' style={{ marginRight: 8 }} />
                  ) : (
                    <DeleteIcon fontSize='small' style={{ marginRight: 8 }} />
                  )}
                  {deletedEmployee ? 'Restore' : 'Delete'}
                </MenuItem>
              )}
              {deletedEmployee && onViewDetails && (
                <MenuItem
                  onClick={e => {
                    e.stopPropagation()
                    handleMenuClose()
                    onViewDetails()
                  }}
                >
                  <VisibilityIcon fontSize='small' style={{ marginRight: 8 }} />
                  View Details
                </MenuItem>
              )}
              <MenuItem
                onClick={e => {
                  e.stopPropagation()
                  handleMenuClose()
                  handleProfileClick()
                }}
              >
                <PermIdentityIcon fontSize='small' style={{ marginRight: 8 }} />
                Profile
              </MenuItem>
            </Menu>
          </Box>
          <Box
            sx={{
              position: 'relative',
              display: 'flex',
              justifyContent: 'center',
              mb: 2
            }}
          >
            {!deletedEmployee && (
              <Tooltip
                title={getAttendanceTooltip(status)}
                arrow
              >
                <Box
                  sx={{
                    position: 'absolute',
                    bottom: 4,
                    right: '28%',
                    width: 14,
                    height: 14,
                    borderRadius: '50%',
                    backgroundColor: getAttendanceDotColor(status),
                    border: '2px solid white',
                    // Was 9999 — that's what let it visually "win" against other
                    // elements. A small value is enough since it only needs to sit
                    // above the avatar right next to it, and `isolation: isolate`
                    // on StyledCard above keeps this contained to the card.
                    zIndex: 2,
                    boxShadow: '0 2px 6px rgba(0,0,0,0.25)'
                  }}
                />
              </Tooltip>
            )}

            {/* ON FIELD — distinct pulsing pin marker, different from the other punch types */}
            {!deletedEmployee && isOnField && (
              <Tooltip title='On Field' arrow>
                <Box
                  sx={{
                    position: 'absolute',
                    top: -4,
                    left: '28%',
                    zIndex: 3,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 0.5,
                    backgroundColor: '#f97316', // orange — stands out from status/attendance colors
                    color: '#fff',
                    borderRadius: '999px',
                    padding: '2px 8px 2px 4px',
                    boxShadow: '0 2px 8px rgba(249,115,22,0.5)',
                    border: '2px solid white',
                    '@keyframes fieldPulse': {
                      '0%': { boxShadow: '0 0 0 0 rgba(249,115,22,0.6)' },
                      '70%': { boxShadow: '0 0 0 6px rgba(249,115,22,0)' },
                      '100%': { boxShadow: '0 0 0 0 rgba(249,115,22,0)' }
                    },
                    animation: 'fieldPulse 1.8s infinite'
                  }}
                >
                  <LocationOnIcon sx={{ fontSize: 16 }} />
                  <Typography sx={{ fontSize: '0.65rem', fontWeight: 700, lineHeight: 1 }}>
                    FIELD
                  </Typography>
                </Box>
              </Tooltip>
            )}

            <Tooltip title={deletedEmployee && onViewDetails ? 'View Ex-Employee Details' : 'View Profile'} arrow>
              <StyledAvatar
                alt={employee.first_name}
                src={employee?.image}
                mode={settings.mode}
                sx={
                  deletedEmployee
                    ? {
                      width: 88,
                      height: 88,
                      fontSize: '1.6rem',
                      fontWeight: 700,
                      bgcolor: settings.mode === 'dark' ? '#3f3f46' : '#fee2e2',
                      color: settings.mode === 'dark' ? '#f8fafc' : '#b91c1c',
                      borderColor: settings.mode === 'dark' ? 'rgba(248,113,113,0.4)' : 'rgba(239,68,68,0.28)'
                    }
                    : undefined
                }
                onClick={e => {
                  e.stopPropagation()
                  handleCardClick()
                }}
              />
            </Tooltip>
          </Box>

          <Typography
            variant={deletedEmployee ? 'h6' : 'h5'}
            component='div'
            align='center'
            sx={{ mt: deletedEmployee ? 1 : 2, fontWeight: 'bold', color: settings.mode === 'dark' ? 'white' : 'black' }}
          >
            {capitalizeWords(employee.first_name)} {capitalizeWords(employee.last_name)}
          </Typography>

          {/* DESIGNATION DISPLAY - Cleaned up to show only title */}
          <Typography
            variant={deletedEmployee ? 'body2' : 'subtitle1'}
            color={deletedEmployee ? 'text.secondary' : settings.mode === 'dark' ? 'white' : 'black'}
            align='center'
            sx={{ mt: 0.5, fontWeight: 500 }}
          >
            {designationDisplay}
          </Typography>

          {!deletedEmployee && (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 1 }}>
              <StyledChip label={employee.status} color={getEmployeeStatusColor(employee.status)} size='small' />
            </Box>
          )}

          {deletedEmployee && employee.code && (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 1, mb: 1.5 }}>
              <Chip
                label={employee.code}
                size='small'
                variant='outlined'
                sx={{ height: 22, fontSize: '0.72rem', fontWeight: 600 }}
              />
            </Box>
          )}

          <EmailContainer sx={deletedEmployee ? { mb: 1.5 } : undefined}>
            <Tooltip title='Click to send email' arrow>
              <EmailTypography
                mode={settings.mode}
                onClick={handleEmailClick}
                sx={
                  deletedEmployee
                    ? {
                      fontSize: '0.78rem',
                      px: 1.25,
                      py: 0.6,
                      width: '100%',
                      borderRadius: 2,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 0.75,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      wordBreak: 'normal',
                      backgroundColor: settings.mode === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.04)'
                    }
                    : undefined
                }
              >
                <EmailIcon fontSize='small' sx={{ fontSize: deletedEmployee ? 15 : undefined, mr: deletedEmployee ? 0 : 1, verticalAlign: 'middle', flexShrink: 0 }} />
                <Box component='span' sx={deletedEmployee ? { overflow: 'hidden', textOverflow: 'ellipsis' } : undefined}>
                  {employee.email || 'N/A'}
                </Box>
              </EmailTypography>
            </Tooltip>
          </EmailContainer>

          {!deletedEmployee && (
            <Typography
              variant='subtitle1'
              color={settings.mode === 'dark' ? 'white' : 'black'}
              align='center'
              sx={{ mt: 2, opacity: 0.8 }}
            >
              {employee.code}
            </Typography>
          )}

          {deletedEmployee && (
            <Box
              sx={{
                mt: 'auto',
                p: 1.25,
                borderRadius: 2.5,
                bgcolor: settings.mode === 'dark' ? 'rgba(239,68,68,0.09)' : 'rgba(239,68,68,0.045)',
                border: '1px solid',
                borderColor: settings.mode === 'dark' ? 'rgba(248,113,113,0.2)' : 'rgba(239,68,68,0.16)',
                display: 'flex',
                flexDirection: 'column',
                gap: 1
              }}
            >
              <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.4, mb: 0.2 }}>
                    <CalendarTodayIcon sx={{ fontSize: 12, color: 'text.secondary' }} />
                    <Typography variant='caption' color='text.secondary' sx={{ fontSize: '0.66rem', fontWeight: 600, letterSpacing: 0.3 }}>
                      JOINED
                    </Typography>
                  </Box>
                  <Typography variant='caption' fontWeight={700} color={settings.mode === 'dark' ? 'white' : 'text.primary'} noWrap display='block'>
                    {formatDisplayDate(employee?.joining_date)}
                  </Typography>
                </Box>
                <Box sx={{ width: '1px', bgcolor: settings.mode === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)' }} />
                <Box sx={{ flex: 1, minWidth: 0, textAlign: 'right' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 0.4, mb: 0.2 }}>
                    <EventBusyIcon sx={{ fontSize: 12, color: isLastWorkedDate ? 'warning.main' : 'error.main' }} />
                    <Typography variant='caption' color={isLastWorkedDate ? 'warning.main' : 'error.main'} sx={{ fontSize: '0.66rem', fontWeight: 700, letterSpacing: 0.3 }}>
                      {isLastWorkedDate ? 'LAST WORKED' : 'LEFT ON'}
                    </Typography>
                  </Box>
                  <Typography
                    variant='caption'
                    fontWeight={700}
                    color={resolvedLeavingDate ? (isLastWorkedDate ? 'warning.main' : 'error.main') : 'text.secondary'}
                    noWrap
                    display='block'
                  >
                    {formatDisplayDate(resolvedLeavingDate)}
                  </Typography>
                </Box>
              </Box>
              {(() => {
                const tenure = calculateTenure(employee?.joining_date, resolvedLeavingDate)

                return (
                  <Box
                    sx={{
                      pt: 0.75,
                      borderTop: '1px dashed',
                      borderColor: settings.mode === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: tenure !== 'N/A' ? 'space-between' : 'flex-end'
                    }}
                  >
                    {tenure !== 'N/A' && (
                      <Typography variant='caption' color='text.secondary' sx={{ fontSize: '0.68rem' }}>
                        Tenure: <strong>{tenure}</strong>
                      </Typography>
                    )}
                    <Typography variant='caption' color='primary.main' fontWeight={600} sx={{ fontSize: '0.68rem' }}>
                      View details →
                    </Typography>
                  </Box>
                )
              })()}
            </Box>
          )}
        </CardContent>
      )}
    </StyledCard>
  )
}

export default EmployeeCard
