'use client'

import { useEffect, useState } from 'react'

import Link from 'next/link'

import { useDispatch, useSelector } from 'react-redux'
import TuneIcon from '@mui/icons-material/Tune'
import WidgetsOutlinedIcon from '@mui/icons-material/WidgetsOutlined'
import CloseIcon from '@mui/icons-material/Close'
import AccessTimeOutlinedIcon from '@mui/icons-material/AccessTimeOutlined'
import EventBusyOutlinedIcon from '@mui/icons-material/EventBusyOutlined'
import FreeBreakfastOutlinedIcon from '@mui/icons-material/FreeBreakfastOutlined'
import AssignmentTurnedInOutlinedIcon from '@mui/icons-material/AssignmentTurnedInOutlined'
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined'
import SupportAgentOutlinedIcon from '@mui/icons-material/SupportAgentOutlined'
import Grid from '@mui/material/Grid'
import {
  Box,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Switch,
  Tooltip,
  Typography,
  alpha,
  useTheme
} from '@mui/material'

import type { AppDispatch, RootState } from '@/redux/store'
import Award from '@views/dashboard/Award'
import Transactions from '@views/dashboard/Transactions'
import UpcomingBirthdays from '@/views/dashboard/UpcomingBirthdays'
import TotalHolidays from '@/views/dashboard/TotolHolidays'
import LocationWisePerformer from '@/views/dashboard/LocationWisePerformer'
import TradingViewWidget from '@views/dashboard/TotalEarning'
import NewYearDashboard from '@/views/dashboard/NewYearDashboard'

// import WorkMixWeatherCard from '@/views/dashboard/WorkMixWeatherCard'
// import LeaveBalanceCard from '@/views/dashboard/LeaveBalanceCard'
import SuperAdminDashboard from '@/views/dashboard/SuperAdmin'
import WorkAnniversary from '@/views/dashboard/WorkAnniversary'
import PunchInOut from '@/views/PunchInOut'

// import Achievement from '@/views/Achievement'
import BirthdayAnimation from '@/components/BirthdayAnimation'
import { fetchConfiguration } from '@/redux/features/configuration/configurationSlice'
import { fetchPreferences, updatePreferences } from '@/redux/features/dashboardPreferences/dashboardPreferencesSlice'
import SixMonthAward from '@/views/dashboard/sixmonthaward'

// import MobileDeviceStatsCard from '@/views/dashboard/MobileDeviceStatsCard'

const DashboardAnalytics = () => {
  const theme = useTheme()
  const isDark = theme.palette.mode === 'dark'

  const [userRole, setUserRole] = useState<string>('')
  const [companyId, setCompanyId] = useState<string>('')
  const [employeeId, setEmployeeId] = useState<string | undefined>(undefined)
  const [selectedDate] = useState<string>(new Date().toISOString().split('T')[0])
  const [open, setOpen] = useState(false)

  const dispatch = useDispatch<AppDispatch>()
  const { data: companyDetails, loading: companyLoading } = useSelector((state: RootState) => state.configuration)
  const { hiddenCards = [] } = useSelector((state: RootState) => state.dashboardPreferences || { hiddenCards: [] })

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const storedUser = JSON.parse(localStorage.getItem('user') || '{}')

      setUserRole(storedUser?.role || '')
      setCompanyId(storedUser?.company_id || '')
      setEmployeeId(storedUser?.id)
    }
  }, [])

  useEffect(() => {
    if (!companyDetails) {
      dispatch(fetchConfiguration())
    }

    if (companyId) {
      dispatch(fetchPreferences({ companyId }))
    }
  }, [dispatch, companyDetails, companyId])

  const dashboardCards = [
    { key: 'LocationWisePerformer', label: 'Location Top Performers', description: 'Branch-wise disbursal leaders' },
    { key: 'sixmonthaward', label: 'Half-Yearly Champion', description: 'Top disbursal, last 6 months' },
    { key: 'UpcomingBirthdays', label: 'Birthdays', description: 'Next 30 days celebrations' },
    { key: 'WorkAnniversary', label: 'Work Anniversaries', description: 'Celebrating milestones' },
    { key: 'Company Holidays', label: 'Holidays', description: 'Upcoming company holidays' },
    { key: 'Award', label: 'Monthly Performer', description: 'Monthly top disbursal performer' },

    // { key: 'Company Achievement', label: 'Company Achievements', description: 'Team milestones & announcements' },
    { key: 'TradingViewWidget', label: 'Market Watch', description: 'Live BSE market overview' },

    // { key: 'MobileDeviceStats', label: 'Mobile App Devices', description: 'Android vs Apple iOS users breakdown' }
  ]

  const quickActions = [
    {
      label: 'Attendance',
      subtitle: 'Logs and punches',
      href: '/attendance',
      icon: <AccessTimeOutlinedIcon sx={{ fontSize: 18 }} />
    },
    {
      label: 'Apply Leave',
      subtitle: 'Request time off',
      href: '/leaves',
      icon: <EventBusyOutlinedIcon sx={{ fontSize: 18 }} />
    },
    {
      label: 'Break Sheet',
      subtitle: 'Manage breaks',
      href: '/breaksheets',
      icon: <FreeBreakfastOutlinedIcon sx={{ fontSize: 18 }} />
    },
    {
      label: 'Timesheets',
      subtitle: 'Daily work logs',
      href: '/timesheets',
      icon: <AssignmentTurnedInOutlinedIcon sx={{ fontSize: 18 }} />
    },
    {
      label: 'My Payslips',
      subtitle: 'Salary and tax',
      href: '/my-payslips',
      icon: <ReceiptLongOutlinedIcon sx={{ fontSize: 18 }} />
    },
    {
      label: 'Raise Query',
      subtitle: 'HR helpdesk',
      href: '/queries',
      icon: <SupportAgentOutlinedIcon sx={{ fontSize: 18 }} />
    }
  ]

  const handleToggle = (card: string) => {
    const newHiddenCards = hiddenCards.includes(card) ? hiddenCards.filter(c => c !== card) : [...hiddenCards, card]

    dispatch(updatePreferences({ companyId, hiddenCards: newHiddenCards }))
  }

  const isHidden = (key: string, legacyKey?: string) =>
    hiddenCards.includes(key) || (legacyKey ? hiddenCards.includes(legacyKey) : false)

  return (
    <>
      <BirthdayAnimation userId={employeeId} />

      <Box sx={{ display: 'flex', flexDirection: 'column' }}>
        {/* Admin Customize Bar */}
        {userRole === '1' && (
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              mt: -1.5,
              mb: 1
            }}
          >
            <Tooltip title='Customize Dashboard Widgets' arrow>
              <Button
                variant='outlined'
                size='small'
                startIcon={<TuneIcon sx={{ fontSize: '13px !important' }} />}
                onClick={() => setOpen(true)}
                sx={{
                  minHeight: 0,
                  height: 24,
                  borderRadius: '7px',
                  textTransform: 'none',
                  fontWeight: 600,
                  fontSize: '0.7rem',
                  lineHeight: 1,
                  px: 1,
                  py: 0,
                  bgcolor: 'background.paper',
                  borderColor: 'divider',
                  color: 'text.secondary',
                  '& .MuiButton-startIcon': { mr: 0.5, ml: 0 },
                  '&:hover': {
                    borderColor: 'primary.main',
                    bgcolor: alpha(theme.palette.primary.main, 0.06),
                    color: 'primary.main'
                  }
                }}
              >
                Customize
              </Button>
            </Tooltip>
          </Box>
        )}

        <Grid container spacing={5} alignItems='stretch'>
          {/* Top 6-Item Quick Actions Strip */}
          {userRole !== '0' && (
            <Grid item xs={12}>
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: {
                    xs: 'repeat(2, 1fr)',
                    sm: 'repeat(3, 1fr)',
                    lg: 'repeat(6, 1fr)'
                  },
                  gap: 3
                }}
              >
                {quickActions.map(action => (
                  <Link key={action.href} href={action.href} style={{ textDecoration: 'none' }}>
                    <Box
                      sx={{
                        px: 2.5,
                        py: 2,
                        borderRadius: '12px',
                        bgcolor: 'background.paper',
                        border: '1px solid',
                        borderColor: isDark ? 'rgba(148, 163, 184, 0.2)' : 'rgba(15, 23, 42, 0.12)',
                        boxShadow: isDark
                          ? '0 4px 12px rgba(0, 0, 0, 0.28)'
                          : '0 2px 8px rgba(15, 23, 42, 0.05)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 2,
                        height: '100%',
                        transition: 'border-color 0.18s ease, box-shadow 0.18s ease, transform 0.18s ease',
                        '&:hover': {
                          transform: 'translateY(-2px)',
                          borderColor: 'primary.main',
                          boxShadow: isDark
                            ? '0 6px 16px rgba(0, 0, 0, 0.4)'
                            : '0 6px 16px rgba(59, 47, 217, 0.12)'
                        }
                      }}
                    >
                      <Box
                        sx={{
                          width: 32,
                          height: 32,
                          borderRadius: '9px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          bgcolor: isDark ? alpha(theme.palette.primary.main, 0.14) : '#EEF0FD',
                          color: 'primary.main',
                          flexShrink: 0
                        }}
                      >
                        {action.icon}
                      </Box>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant='subtitle2' fontWeight={700} color='text.primary' lineHeight={1.2} noWrap>
                          {action.label}
                        </Typography>
                        <Typography variant='caption' color='text.secondary' display='block' noWrap sx={{ fontSize: '0.7rem' }}>
                          {action.subtitle}
                        </Typography>
                      </Box>
                    </Box>
                  </Link>
                ))}
              </Box>
            </Grid>
          )}

          {/* Row 1: Greeting/Punch (6) + Monthly Performer (6) */}
          <Grid item xs={12} md={6} lg={userRole !== '0' && !isHidden('Award') ? 6 : 6} sx={{ display: 'flex' }}>
            <Box sx={{ width: '100%' }}>
              <PunchInOut selectedDate={selectedDate} selectedEmployeeId={employeeId} isMinimalView={true} />
            </Box>
          </Grid>

          {userRole !== '0' && !isHidden('Award') ? (
            <Grid item xs={12} md={6} lg={6} sx={{ display: 'flex' }}>
              <Box sx={{ width: '100%' }}>
                <Award />
              </Box>
            </Grid>
          ) : (
            <Grid item xs={12} md={6} lg={6} sx={{ display: 'flex' }}>
              <Transactions />
            </Grid>
          )}

          {/* Role-Based Dashboard Content */}
          {userRole === '0' ? (
            <Grid item xs={12}>
              <SuperAdminDashboard />
            </Grid>
          ) : (
            <>
              {/* Row 2: Announcements (7) + Our Mission (5) */}
              <Grid item xs={12} lg={7} sx={{ display: 'flex' }}>
                <NewYearDashboard companyDetails={companyDetails} loading={companyLoading} />
              </Grid>

              <Grid item xs={12} lg={5} sx={{ display: 'flex' }}>
                <Transactions />
              </Grid>

              {/* Row 3: Location Top Performers (7) + Half-Yearly Champion (5) */}
              {!isHidden('LocationWisePerformer') && (
                <Grid item xs={12} lg={!isHidden('sixmonthaward') ? 7 : 12}>
                  <LocationWisePerformer />
                </Grid>
              )}

              {!isHidden('sixmonthaward') && (
                <Grid item xs={12} lg={!isHidden('LocationWisePerformer') ? 5 : 12}>
                  <SixMonthAward />
                </Grid>
              )}

              {/* Row 4: Holidays (5) + Market Watch (7) */}
              {!isHidden('Company Holidays', 'Achievement') && (
                <Grid item xs={12} lg={!isHidden('TradingViewWidget') ? 5 : 12}>
                  <TotalHolidays />
                </Grid>
              )}

              {/* {!isHidden('Company Achievement', 'Achievement') && (
                <Grid item xs={12} lg={7}>
                  <Achievement />
                </Grid>
              )} */}

              {!isHidden('TradingViewWidget') && (
                <Grid item xs={12} lg={!isHidden('Company Holidays', 'Achievement') ? 7 : 12}>
                  <TradingViewWidget />
                </Grid>
              )}

              {/* Row 5: Birthdays (6) + Work Anniversaries (6) */}
              {!isHidden('UpcomingBirthdays') && (
                <Grid item xs={12} md={6}>
                  <UpcomingBirthdays companyDetails={companyDetails} loading={companyLoading} />
                </Grid>
              )}

              {!isHidden('WorkAnniversary') && (
                <Grid item xs={12} md={6}>
                  <WorkAnniversary companyDetails={companyDetails} loading={companyLoading} />
                </Grid>
              )}

              {/* Row 6 (Admin): Mobile App Devices (Android vs Apple) */}
              {/* {userRole === '1' && !isHidden('MobileDeviceStats') && (
                <Grid item xs={12}>
                  <MobileDeviceStatsCard />
                </Grid>
              )} */}
            </>
          )}
        </Grid>
      </Box>

      {/* Customization Modal */}
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        maxWidth='sm'
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: '16px',
            backgroundImage: 'none'
          }
        }}
      >
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 1.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Box
              sx={{
                width: 36,
                height: 36,
                borderRadius: '10px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                bgcolor: alpha(theme.palette.primary.main, 0.12),
                color: 'primary.main'
              }}
            >
              <WidgetsOutlinedIcon fontSize='small' />
            </Box>
            <Box>
              <Typography variant='h6' fontWeight={700}>
                Customize Dashboard
              </Typography>
              <Typography variant='caption' color='text.secondary'>
                Show or hide widgets for your workspace
              </Typography>
            </Box>
          </Box>
          <IconButton size='small' onClick={() => setOpen(false)}>
            <CloseIcon fontSize='small' />
          </IconButton>
        </DialogTitle>

        <DialogContent dividers sx={{ p: 0 }}>
          <List disablePadding>
            {dashboardCards.map((card, index) => {
              const checked = !hiddenCards.includes(card.key)

              return (
                <ListItem
                  key={card.key}
                  divider={index < dashboardCards.length - 1}
                  secondaryAction={
                    <Switch edge='end' checked={checked} onChange={() => handleToggle(card.key)} color='primary' />
                  }
                  sx={{
                    px: 3,
                    py: 1.5,
                    '&:hover': { bgcolor: 'action.hover' }
                  }}
                >
                  <ListItemText
                    primary={
                      <Typography variant='subtitle2' fontWeight={600}>
                        {card.label}
                      </Typography>
                    }
                    secondary={
                      <Typography variant='caption' color='text.secondary'>
                        {card.description}
                      </Typography>
                    }
                  />
                </ListItem>
              )
            })}
          </List>
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button
            variant='contained'
            onClick={() => setOpen(false)}
            sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 600, px: 3 }}
          >
            Done
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}

export default DashboardAnalytics
