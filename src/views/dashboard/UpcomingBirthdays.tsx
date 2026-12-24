import React, { useEffect } from 'react'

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
  Tooltip,
  Chip,
  alpha,
  useTheme
} from '@mui/material'
import CakeRoundedIcon from '@mui/icons-material/CakeRounded'
import CelebrationRoundedIcon from '@mui/icons-material/CelebrationRounded'
import PersonRoundedIcon from '@mui/icons-material/PersonRounded'

import { fetchUpcomingBirthdays } from '@/redux/features/employees/employeesSlice'
import type { AppDispatch, RootState } from '@/redux/store'
import { utility } from '@/utility'
import useRouterWithMount from '@/utility/useRouterWithMount'

interface UpcomingBirthdaysProps {
  companyDetails: any
  loading: boolean
}

const UpcomingBirthdays: React.FC<UpcomingBirthdaysProps> = ({ companyDetails, loading }) => {
  const theme = useTheme()
  const isDark = theme.palette.mode === 'dark'

  const dispatch = useDispatch<AppDispatch>()
  const { upcomingBirthdays } = useSelector((state: RootState) => state.upcomingBirthdays)

  const { navigateToProfile } = useRouterWithMount()
  const { capitalizeFirstLetter } = utility()

  useEffect(() => {
    dispatch(fetchUpcomingBirthdays(30))
  }, [dispatch])

  const today = dayjs()

  const getNextBirthdayDate = (dob: string) => {
    const birth = dayjs(dob)
    let thisYearBirthday = birth.year(today.year())

    if (thisYearBirthday.isBefore(today, 'day')) {
      thisYearBirthday = thisYearBirthday.add(1, 'year')
    }

    return thisYearBirthday
  }

  const todayBirthdays = upcomingBirthdays.filter(row => getNextBirthdayDate(row.dob).isSame(today, 'day'))
  const upcomingWithoutToday = upcomingBirthdays.filter(row => !getNextBirthdayDate(row.dob).isSame(today, 'day'))
  const allUpcoming = upcomingWithoutToday

  let nextBirthdayEmployees: typeof upcomingBirthdays = []
  let nextBirthdayKey: string | null = null

  if (todayBirthdays.length === 0 && allUpcoming.length > 0) {
    const groupedUpcoming = allUpcoming.reduce(
      (acc: Record<string, { employees: typeof upcomingBirthdays; diff: number }>, curr) => {
        const nextDate = getNextBirthdayDate(curr.dob)
        const key = nextDate.format('YYYY-MM-DD')
        const diff = nextDate.diff(today, 'day')

        if (!acc[key]) {
          acc[key] = { employees: [curr], diff }
        } else {
          acc[key].employees.push(curr)
        }

        return acc
      },
      {}
    )

    const groupsArray = Object.entries(groupedUpcoming)

    if (groupsArray.length > 0) {
      groupsArray.sort((a, b) => a[1].diff - b[1].diff)
      const [firstKey, firstValue] = groupsArray[0]

      nextBirthdayEmployees = firstValue.employees
      nextBirthdayKey = firstKey
    }
  }

  const remainingUpcoming =
    todayBirthdays.length > 0
      ? allUpcoming
      : allUpcoming.filter(employee => {
          if (!nextBirthdayKey) return true

          return getNextBirthdayDate(employee.dob).format('YYYY-MM-DD') !== nextBirthdayKey
        })

  const spotlightList = todayBirthdays.length > 0 ? todayBirthdays : nextBirthdayEmployees
  const isTodaySpotlight = todayBirthdays.length > 0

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
      {/* Card Header */}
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
                ? alpha('#EC4899', 0.2)
                : 'linear-gradient(135deg, #FCE7F3 0%, #FBCFE8 100%)',
              color: isDark ? '#F472B6' : '#DB2777',
              flexShrink: 0
            }}
          >
            <CakeRoundedIcon fontSize='small' />
          </Box>
          <Box>
            <Typography variant='h6' fontWeight={700} sx={{ lineHeight: 1.2 }}>
              Birthdays
            </Typography>
            <Typography variant='caption' color='text.secondary'>
              Next 30 days celebrations
            </Typography>
          </Box>
        </Box>

        <Chip
          label={`${upcomingBirthdays.length} Upcoming`}
          size='small'
          sx={{
            fontWeight: 700,
            bgcolor: isDark ? alpha('#EC4899', 0.18) : '#FDF2F8',
            color: isDark ? '#F472B6' : '#BE185D',
            border: '1px solid',
            borderColor: isDark ? alpha('#F472B6', 0.28) : alpha('#EC4899', 0.24)
          }}
        />
      </Box>

      <CardContent sx={{ px: 4.5, pt: 4, pb: 4, flex: 1, display: 'flex', flexDirection: 'column', gap: 3.5 }}>
        {/* Spotlight Band */}
        {spotlightList.length > 0 && (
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
                ? 'linear-gradient(135deg, #311042 0%, #581C87 55%, #831843 100%)'
                : 'linear-gradient(135deg, #3730A3 0%, #7E22CE 54%, #DB2777 100%)',
              border: '1px solid rgba(255, 255, 255, 0.14)',
              boxShadow: isDark
                ? '0 8px 24px rgba(0, 0, 0, 0.35)'
                : '0 8px 22px rgba(126, 34, 206, 0.22)',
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
              icon={<CelebrationRoundedIcon sx={{ fontSize: '14px !important', color: '#FDE68A !important' }} />}
              label={
                isTodaySpotlight
                  ? 'Happy Birthday Today!'
                  : `Coming up on ${dayjs(nextBirthdayEmployees[0].dob).format('D MMM')}`
              }
              size='small'
              sx={{
                mb: 2,
                bgcolor: 'rgba(255,255,255,0.16)',
                color: '#FFFFFF',
                fontWeight: 700,
                border: '1px solid rgba(255,255,255,0.24)'
              }}
            />

            {isTodaySpotlight && (
              <Typography variant='body2' sx={{ color: 'rgba(255,255,255,0.92)', mb: 3, fontWeight: 500 }}>
                Warm wishes from your{' '}
                <Box component='span' sx={{ color: '#FDE68A', fontWeight: 700 }}>
                  {loading ? '...' : companyDetails?.name || 'Company'}
                </Box>{' '}
                family!
              </Typography>
            )}

            <Grid container spacing={2} justifyContent='center'>
              {spotlightList.map((emp, index) => {
                const spotInitials =
                  `${(emp.first_name?.[0] || '').toUpperCase()}${(emp.last_name?.[0] || '').toUpperCase()}` || ''

                return (
                  <Grid item key={emp._id || index} xs={6} sm={4}>
                    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
                      <Tooltip title='View Profile' arrow>
                        <Avatar
                          src={emp.image}
                          alt={`${emp.first_name} ${emp.last_name}`}
                          onClick={() => navigateToProfile(emp?._id)}
                          sx={{
                            width: 72,
                            height: 72,
                            border: '3px solid #FDE68A',
                            boxShadow: '0 8px 22px rgba(0, 0, 0, 0.28)',
                            background: emp.image
                              ? undefined
                              : 'linear-gradient(135deg, #FB7185 0%, #E11D48 100%)',
                            color: '#FFFFFF',
                            fontWeight: 800,
                            fontSize: '1.15rem',
                            cursor: 'pointer',
                            transition: 'transform 0.2s ease',
                            '&:hover': { transform: 'scale(1.06)' }
                          }}
                        >
                          {!emp.image && (spotInitials || <PersonRoundedIcon />)}
                        </Avatar>
                      </Tooltip>
                      <Typography variant='subtitle2' sx={{ color: '#FFFFFF', fontWeight: 700, lineHeight: 1.25 }}>
                        {capitalizeFirstLetter(emp.first_name)} {capitalizeFirstLetter(emp.last_name)}
                      </Typography>
                      <Typography variant='caption' sx={{ color: 'rgba(255,255,255,0.82)' }} noWrap>
                        {emp.designation}
                      </Typography>
                    </Box>
                  </Grid>
                )
              })}
            </Grid>
          </Box>
        )}

        {/* Remaining Upcoming List */}
        <Box
          sx={{
            flex: 1,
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
              Other Upcoming Birthdays
            </Typography>
          </Box>

          {remainingUpcoming.length === 0 ? (
            <Box sx={{ py: 5, textAlign: 'center' }}>
              <Typography variant='body2' color='text.secondary'>
                No more upcoming birthdays
              </Typography>
            </Box>
          ) : (
            <List disablePadding sx={{ maxHeight: 310, overflowY: 'auto' }}>
              {remainingUpcoming.map((row, index) => {
                const daysLeft = getNextBirthdayDate(row.dob).startOf('day').diff(today.startOf('day'), 'day')
                const countdownText = daysLeft === 0 ? 'Today' : daysLeft === 1 ? 'Tomorrow' : `In ${daysLeft}d`

                const rowInitials =
                  `${(row.first_name?.[0] || '').toUpperCase()}${(row.last_name?.[0] || '').toUpperCase()}` || ''

                return (
                  <React.Fragment key={row._id || index}>
                    {index > 0 && <Divider />}
                    <ListItem
                      sx={{
                        py: 2.25,
                        px: 3.5,
                        transition: 'background-color 0.2s ease',
                        '&:hover': { bgcolor: isDark ? alpha('#EC4899', 0.06) : '#FFF5F8' }
                      }}
                    >
                      <ListItemAvatar sx={{ minWidth: 56 }}>
                        <Tooltip title='View Profile' arrow>
                          <Avatar
                            src={row.image}
                            alt={`${row.first_name} ${row.last_name}`}
                            onClick={() => navigateToProfile(row?._id)}
                            sx={{
                              width: 44,
                              height: 44,
                              cursor: 'pointer',
                              border: `2px solid ${alpha('#EC4899', 0.35)}`,
                              background: row.image
                                ? undefined
                                : 'linear-gradient(135deg, #FB7185 0%, #E11D48 100%)',
                              color: '#FFFFFF',
                              fontWeight: 700,
                              fontSize: '0.82rem'
                            }}
                          >
                            {!row.image && (rowInitials || <PersonRoundedIcon fontSize='small' />)}
                          </Avatar>
                        </Tooltip>
                      </ListItemAvatar>

                      <ListItemText
                        sx={{ minWidth: 0, pr: 1.5 }}
                        primary={
                          <Typography variant='subtitle2' fontWeight={700} color='text.primary' noWrap>
                            {capitalizeFirstLetter(row.first_name)} {capitalizeFirstLetter(row.last_name)}
                          </Typography>
                        }
                        secondary={
                          <Typography variant='caption' color='text.secondary' display='block' noWrap>
                            {row.designation}
                          </Typography>
                        }
                      />

                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, flexShrink: 0 }}>
                        <Chip
                          label={countdownText}
                          size='small'
                          sx={{
                            fontWeight: 700,
                            fontSize: '0.68rem',
                            bgcolor: isDark ? alpha('#EC4899', 0.18) : '#FDF2F8',
                            color: isDark ? '#F472B6' : '#BE185D',
                            border: '1px solid',
                            borderColor: isDark ? alpha('#F472B6', 0.25) : alpha('#EC4899', 0.2)
                          }}
                        />
                        <Chip
                          label={dayjs(row.dob).format('D MMM')}
                          size='small'
                          sx={{
                            fontWeight: 700,
                            fontSize: '0.72rem',
                            bgcolor: isDark ? alpha('#6366F1', 0.18) : '#EEF2FF',
                            color: isDark ? '#A5B4FC' : '#3B2FD9'
                          }}
                        />
                      </Box>
                    </ListItem>
                  </React.Fragment>
                )
              })}
            </List>
          )}
        </Box>
      </CardContent>
    </Card>
  )
}

export default UpcomingBirthdays
