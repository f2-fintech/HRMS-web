import React, { useEffect, useState } from 'react'

import { useDispatch, useSelector } from 'react-redux'
import dayjs from 'dayjs'
import {
  Card,
  CardContent,
  Typography,
  Avatar,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Divider,
  Box,
  Grid,
  Alert,
  Tooltip,
  Chip,
  alpha,
  useTheme
} from '@mui/material'
import WorkRoundedIcon from '@mui/icons-material/WorkRounded'
import PersonRoundedIcon from '@mui/icons-material/PersonRounded'
import StarRoundedIcon from '@mui/icons-material/StarRounded'
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded'
import MilitaryTechRoundedIcon from '@mui/icons-material/MilitaryTechRounded'

import { fetchWorkAnniversaries } from '@/redux/features/employees/employeesSlice'
import type { AppDispatch, RootState } from '@/redux/store'
import { utility } from '@/utility'
import useRouterWithMount from '@/utility/useRouterWithMount'

/*
const MilestoneLegend = () => {
  const theme = useTheme()
  const isDark = theme.palette.mode === 'dark'

  const tiers = [
    { icon: <StarRoundedIcon sx={{ fontSize: 15, color: '#A855F7' }} />, label: '1–3 Yrs' },
    { icon: <EmojiEventsRoundedIcon sx={{ fontSize: 15, color: '#0EA5E9' }} />, label: '3–5 Yrs' },
    { icon: <MilitaryTechRoundedIcon sx={{ fontSize: 15, color: '#F59E0B' }} />, label: '5+ Yrs' }
  ]

  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
      {tiers.map(t => (
        <Chip
          key={t.label}
          icon={t.icon}
          label={t.label}
          size='small'
          variant='outlined'
          sx={{
            height: 26,
            fontSize: '0.72rem',
            fontWeight: 600,
            borderColor: 'divider',
            bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#F8FAFC'
          }}
        />
      ))}
    </Box>
  )
}
*/

const WorkAnniversary = ({
  companyDetails,
  loading
}: {
  companyDetails: any
  loading: boolean
}) => {
  const theme = useTheme()
  const isDark = theme.palette.mode === 'dark'

  const dispatch = useDispatch<AppDispatch>()
  const { capitalizeFirstLetter } = utility()
  const [error, setError] = useState<string | null>(null)
  const { navigateToProfile } = useRouterWithMount()

  const { workAnniversaries, loadingAnniversaries, error: reduxError } = useSelector(
    (state: RootState) => state.employees
  )

  useEffect(() => {
    dispatch(fetchWorkAnniversaries(30))
      .unwrap()
      .catch(err => setError(err?.message || 'Something went wrong'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch])

  const today = dayjs().startOf('day')

  const calculateYearsOfService = (joiningDate: string) => {
    const start = dayjs(joiningDate).startOf('day')

    if (!start.isValid() || start.isAfter(today, 'day')) return 0

    return today.diff(start, 'year')
  }

  const getNextAnniversaryDate = (joiningDate: string) => {
    const start = dayjs(joiningDate).startOf('day')

    if (!start.isValid() || start.isAfter(today, 'day')) return null

    const yearsCompleted = today.diff(start, 'year')

    if (yearsCompleted < 1) return start.add(1, 'year')

    let next = start.year(today.year())

    if (next.isBefore(today, 'day')) next = next.add(1, 'year')

    return next
  }

  const daysUntilNextAnniversary = (joiningDate: string) => {
    const next = getNextAnniversaryDate(joiningDate)

    if (!next) return Number.POSITIVE_INFINITY

    return next.startOf('day').diff(today, 'day')
  }

  const getYearsCompleting = (joiningDate: string) => {
    const start = dayjs(joiningDate).startOf('day')

    if (!start.isValid() || start.isAfter(today, 'day')) return 0

    return today.diff(start, 'year') + 1
  }

  const getCelebrationIcon = (years: number) => {
    if (years >= 5) return <MilitaryTechRoundedIcon sx={{ fontSize: 18, color: '#F59E0B' }} />
    if (years >= 3) return <EmojiEventsRoundedIcon sx={{ fontSize: 18, color: '#0EA5E9' }} />
    if (years >= 1) return <StarRoundedIcon sx={{ fontSize: 18, color: '#A855F7' }} />

    return null
  }

  const isTodayAnniversary = (joiningDate: string) => {
    const start = dayjs(joiningDate).startOf('day')

    if (!start.isValid() || start.isAfter(today, 'day')) return false

    const yearsCompleted = today.diff(start, 'year')

    return yearsCompleted >= 1 && start.format('MM-DD') === today.format('MM-DD')
  }

  const getTodayAnniversaryIcon = (joiningDate: string) => {
    if (!isTodayAnniversary(joiningDate)) return null

    return getCelebrationIcon(calculateYearsOfService(joiningDate))
  }

  if (loadingAnniversaries) {
    return (
      <Card sx={{ borderRadius: '16px', height: '100%' }}>
        <CardContent sx={{ py: 6, textAlign: 'center' }}>
          <Typography variant='body2' color='text.secondary'>
            Loading work anniversaries...
          </Typography>
        </CardContent>
      </Card>
    )
  }

  if (error || reduxError) {
    return <Alert severity='error'>{error || reduxError}</Alert>
  }

  const safeAnniversaries = (workAnniversaries || []).filter(emp => emp?.joining_date && dayjs(emp.joining_date).isValid())
  const todayAnniversaries = safeAnniversaries.filter(emp => isTodayAnniversary(emp.joining_date))

  const upcomingAnniversariesSorted = safeAnniversaries
    .filter(emp => !isTodayAnniversary(emp.joining_date))
    .filter(emp => daysUntilNextAnniversary(emp.joining_date) > 0)
    .sort((a, b) => daysUntilNextAnniversary(a.joining_date) - daysUntilNextAnniversary(b.joining_date))
    .slice(0, 2)

  const otherWorkAnniversariesList = safeAnniversaries
    .filter(emp => !isTodayAnniversary(emp.joining_date))
    .sort((a, b) => daysUntilNextAnniversary(a.joining_date) - daysUntilNextAnniversary(b.joining_date))
    .slice(0, 3)

  return (
    <Card
      sx={{
        height: '100%',
        borderRadius: '16px',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column'
      }}
    >
      {/* Header */}
      <Box
        sx={{
          px: 4.5,
          py: 3,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid',
          borderColor: 'divider'
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5 }}>
          <Box
            sx={{
              width: 40,
              height: 40,
              borderRadius: '11px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: isDark
                ? alpha('#6366F1', 0.22)
                : 'linear-gradient(135deg, #E0E7FF 0%, #C7D2FE 100%)',
              color: isDark ? '#A5B4FC' : '#3B2FD9',
              flexShrink: 0
            }}
          >
            <WorkRoundedIcon fontSize='small' />
          </Box>
          <Box>
            <Typography variant='h6' fontWeight={700} sx={{ lineHeight: 1.2 }}>
              Work Anniversaries
            </Typography>
            <Typography variant='caption' color='text.secondary'>
              Celebrating team milestones
            </Typography>
          </Box>
        </Box>

        <Chip
          label={`${safeAnniversaries.length} Upcoming`}
          size='small'
          sx={{
            fontWeight: 700,
            bgcolor: isDark ? alpha('#38BDF8', 0.18) : '#EEF2FF',
            color: isDark ? '#7DD3FC' : '#3B2FD9',
            border: '1px solid',
            borderColor: isDark ? alpha('#38BDF8', 0.28) : alpha('#6366F1', 0.24)
          }}
        />
      </Box>

      <CardContent sx={{ px: 4.5, pt: 4, pb: 4, flex: 1, display: 'flex', flexDirection: 'column', gap: 3.5 }}>
        {/* Today or Upcoming Spotlight */}
        {todayAnniversaries.length > 0 ? (
          <Box
            sx={{
              px: 4,
              py: 4,
              minHeight: 224,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center',
              borderRadius: '14px',
              textAlign: 'center',
              position: 'relative',
              overflow: 'hidden',
              background: isDark
                ? 'linear-gradient(135deg, #171547 0%, #1E293B 55%, #0C4A6E 100%)'
                : 'linear-gradient(135deg, #1E1B4B 0%, #3730A3 55%, #0284C7 100%)',
              border: '1px solid rgba(255, 255, 255, 0.14)',
              boxShadow: isDark
                ? '0 8px 24px rgba(0, 0, 0, 0.35)'
                : '0 8px 22px rgba(2, 132, 199, 0.22)',
              color: '#FFFFFF'
            }}
          >
            <Box
              sx={{
                position: 'absolute',
                top: -36,
                right: -36,
                width: 120,
                height: 120,
                borderRadius: '50%',
                bgcolor: 'rgba(255,255,255,0.08)',
                pointerEvents: 'none'
              }}
            />
            <Chip
              label="Today's Work Anniversary Celebration"
              size='small'
              sx={{
                mb: 2,
                bgcolor: 'rgba(255,255,255,0.16)',
                color: '#FFFFFF',
                fontWeight: 700,
                border: '1px solid rgba(255,255,255,0.22)'
              }}
            />
            <Typography variant='body2' sx={{ color: 'rgba(255,255,255,0.9)', mb: 3 }}>
              Your journey with{' '}
              <Box component='span' sx={{ color: '#FDE68A', fontWeight: 700 }}>
                {loading ? '...' : companyDetails?.name || 'Your Company'}
              </Box>{' '}
              has been inspiring!
            </Typography>

            <Grid container spacing={2} justifyContent='center'>
              {todayAnniversaries.map((employee, index) => {
                const yearsCompleted = calculateYearsOfService(employee.joining_date)

                const spotInitials =
                  `${(employee.first_name?.[0] || '').toUpperCase()}${(employee.last_name?.[0] || '').toUpperCase()}` || ''

                return (
                  <Grid item key={employee._id || index} xs={12} sm={6} md={4}>
                    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
                      <Tooltip title='View Profile' arrow>
                        <Avatar
                          src={employee.image}
                          alt={`${employee.first_name} ${employee.last_name}`}
                          onClick={() => navigateToProfile(employee?._id)}
                          sx={{
                            width: 72,
                            height: 72,
                            border: '3px solid #7DD3FC',
                            boxShadow: '0 8px 22px rgba(0, 0, 0, 0.28)',
                            background: employee.image
                              ? undefined
                              : 'linear-gradient(135deg, #6366F1 0%, #0EA5E9 100%)',
                            color: '#FFFFFF',
                            fontWeight: 800,
                            fontSize: '1.15rem',
                            cursor: 'pointer'
                          }}
                        >
                          {!employee.image && (spotInitials || <PersonRoundedIcon />)}
                        </Avatar>
                      </Tooltip>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                        <Typography variant='subtitle2' sx={{ color: '#FFFFFF', fontWeight: 700 }}>
                          {capitalizeFirstLetter(employee.first_name)} {capitalizeFirstLetter(employee.last_name)}
                        </Typography>
                        {getTodayAnniversaryIcon(employee.joining_date)}
                      </Box>
                      <Typography variant='caption' sx={{ color: '#BAE6FD', fontWeight: 600 }}>
                        Completed {yearsCompleted} {yearsCompleted === 1 ? 'year' : 'years'}
                      </Typography>
                    </Box>
                  </Grid>
                )
              })}
            </Grid>
          </Box>
        ) : (
          upcomingAnniversariesSorted.length > 0 && (
            <Box
              sx={{
                px: 4,
                py: 4,
                minHeight: 224,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center',
                borderRadius: '14px',
                textAlign: 'center',
                position: 'relative',
                overflow: 'hidden',
                background: isDark
                  ? 'linear-gradient(135deg, #171547 0%, #1E293B 55%, #0C4A6E 100%)'
                  : 'linear-gradient(135deg, #1E1B4B 0%, #3730A3 55%, #0284C7 100%)',
                border: '1px solid rgba(255, 255, 255, 0.14)',
                boxShadow: isDark
                  ? '0 8px 24px rgba(0, 0, 0, 0.35)'
                  : '0 8px 22px rgba(2, 132, 199, 0.22)',
                color: '#FFFFFF'
              }}
            >
              <Box
                sx={{
                  position: 'absolute',
                  top: -36,
                  right: -36,
                  width: 120,
                  height: 120,
                  borderRadius: '50%',
                  bgcolor: 'rgba(255,255,255,0.08)',
                  pointerEvents: 'none'
                }}
              />
              <Chip
                label='Upcoming Milestone Spotlight'
                size='small'
                sx={{
                  mb: 2.5,
                  bgcolor: 'rgba(255,255,255,0.16)',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  border: '1px solid rgba(255,255,255,0.22)'
                }}
              />

              <Grid container spacing={2} justifyContent='center'>
                {upcomingAnniversariesSorted.map((employee, index) => {
                  const yearsCompleting = getYearsCompleting(employee.joining_date)
                  const anniversaryDate = getNextAnniversaryDate(employee.joining_date)

                  const spotInitials =
                    `${(employee.first_name?.[0] || '').toUpperCase()}${(employee.last_name?.[0] || '').toUpperCase()}` || ''

                  return (
                    <Grid item key={employee._id || index} xs={12} sm={6}>
                      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
                        <Tooltip title='View Profile' arrow>
                          <Avatar
                            src={employee.image}
                            alt={`${employee.first_name} ${employee.last_name}`}
                            onClick={() => navigateToProfile(employee?._id)}
                            sx={{
                              width: 72,
                              height: 72,
                              border: '3px solid #7DD3FC',
                              boxShadow: '0 8px 22px rgba(0, 0, 0, 0.28)',
                              background: employee.image
                                ? undefined
                                : 'linear-gradient(135deg, #6366F1 0%, #0EA5E9 100%)',
                              color: '#FFFFFF',
                              fontWeight: 800,
                              fontSize: '1.15rem',
                              cursor: 'pointer'
                            }}
                          >
                            {!employee.image && (spotInitials || <PersonRoundedIcon />)}
                          </Avatar>
                        </Tooltip>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                          <Typography variant='subtitle2' sx={{ color: '#FFFFFF', fontWeight: 700 }}>
                            {capitalizeFirstLetter(employee.first_name)} {capitalizeFirstLetter(employee.last_name)}
                          </Typography>
                          {getCelebrationIcon(yearsCompleting)}
                        </Box>
                        <Typography variant='caption' sx={{ color: '#BAE6FD', fontWeight: 600 }}>
                          {anniversaryDate ? anniversaryDate.format('D MMM') : '—'} • Completing {yearsCompleting}{' '}
                          {yearsCompleting === 1 ? 'year' : 'years'}
                        </Typography>
                      </Box>
                    </Grid>
                  )
                })}
              </Grid>
            </Box>
          )
        )}

        {/* Other Work Anniversaries List */}
        <Box
          sx={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            borderRadius: '14px',
            border: '1px solid',
            borderColor: 'divider',
            overflow: 'hidden',
            bgcolor: 'background.paper'
          }}
        >
          <Box
            sx={{
              px: 3.5,
              py: 2,
              borderBottom: '1px solid',
              borderColor: 'divider',
              bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#F8FAFC'
            }}
          >
            <Typography
              variant='caption'
              fontWeight={700}
              color='text.secondary'
              sx={{ textTransform: 'uppercase', letterSpacing: '0.06em' }}
            >
              Other Work Anniversaries
            </Typography>
          </Box>

          {otherWorkAnniversariesList.length === 0 ? (
            <Box sx={{ py: 5, textAlign: 'center' }}>
              <Typography variant='body2' color='text.secondary'>
                No upcoming work anniversaries
              </Typography>
            </Box>
          ) : (
            <List disablePadding sx={{ maxHeight: 310, overflowY: 'auto' }}>
              {otherWorkAnniversariesList.map((employee, index) => {
                const joiningDate = dayjs(employee.joining_date).startOf('day')
                const yearsCompleting = getYearsCompleting(employee.joining_date)
                const daysLeft = daysUntilNextAnniversary(employee.joining_date)

                const rowInitials =
                  `${(employee.first_name?.[0] || '').toUpperCase()}${(employee.last_name?.[0] || '').toUpperCase()}` || ''

                const countdownText =
                  daysLeft === 0 ? 'Today' : daysLeft === 1 ? 'Tomorrow' : Number.isFinite(daysLeft) ? `In ${daysLeft}d` : ''

                return (
                  <React.Fragment key={employee._id || index}>
                    {index > 0 && <Divider />}
                    <ListItem
                      sx={{
                        py: 2.25,
                        px: 3.5,
                        transition: 'background-color 0.2s ease',
                        '&:hover': { bgcolor: isDark ? alpha('#38BDF8', 0.06) : '#F0F9FF' }
                      }}
                    >
                      <ListItemAvatar sx={{ minWidth: 56 }}>
                        <Tooltip title='View Profile' arrow>
                          <Avatar
                            src={employee.image}
                            alt={`${employee.first_name} ${employee.last_name}`}
                            onClick={() => navigateToProfile(employee?._id)}
                            sx={{
                              width: 44,
                              height: 44,
                              cursor: 'pointer',
                              border: `2px solid ${alpha('#0EA5E9', 0.35)}`,
                              background: employee.image
                                ? undefined
                                : 'linear-gradient(135deg, #6366F1 0%, #0EA5E9 100%)',
                              color: '#FFFFFF',
                              fontWeight: 700,
                              fontSize: '0.82rem'
                            }}
                          >
                            {!employee.image && (rowInitials || <PersonRoundedIcon fontSize='small' />)}
                          </Avatar>
                        </Tooltip>
                      </ListItemAvatar>

                      <ListItemText
                        sx={{ minWidth: 0, pr: 1.5 }}
                        primary={
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, minWidth: 0 }}>
                            <Typography variant='subtitle2' fontWeight={700} color='text.primary' noWrap>
                              {capitalizeFirstLetter(employee.first_name)} {capitalizeFirstLetter(employee.last_name)}
                            </Typography>
                            {getCelebrationIcon(yearsCompleting)}
                          </Box>
                        }
                        secondary={
                          <Typography variant='caption' color='text.secondary' display='block' noWrap>
                            {joiningDate.format('D MMM YYYY')} • Completing {yearsCompleting}{' '}
                            {yearsCompleting === 1 ? 'year' : 'years'} · {employee.designation}
                          </Typography>
                        }
                      />

                      {countdownText && (
                        <Chip
                          label={countdownText}
                          size='small'
                          sx={{
                            fontWeight: 700,
                            fontSize: '0.68rem',
                            flexShrink: 0,
                            bgcolor: isDark ? alpha('#38BDF8', 0.18) : '#E0F2FE',
                            color: isDark ? '#7DD3FC' : '#0369A1',
                            border: '1px solid',
                            borderColor: isDark ? alpha('#38BDF8', 0.25) : alpha('#0EA5E9', 0.2)
                          }}
                        />
                      )}
                    </ListItem>
                  </React.Fragment>
                )
              })}
            </List>
          )}
          {/* <Box
            sx={{
              mt: 'auto',
              px: 3.5,
              py: 1.75,
              borderTop: '1px solid',
              borderColor: 'divider',
              bgcolor: isDark ? 'rgba(255,255,255,0.02)' : '#F8FAFC',
              display: 'flex',
              justifyContent: 'center'
            }}
          >
            <MilestoneLegend />
          </Box> */}
        </Box>
      </CardContent>
    </Card>
  )
}

export default WorkAnniversary
