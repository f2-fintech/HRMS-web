import React, { useEffect } from 'react'

import { useDispatch, useSelector } from 'react-redux'
import {
  Card,
  Typography,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Box,
  alpha,
  useTheme
} from '@mui/material'
import EventAvailableIcon from '@mui/icons-material/EventAvailable'
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth'
import BeachAccessRoundedIcon from '@mui/icons-material/BeachAccessRounded'

import type { AppDispatch, RootState } from '@/redux/store'
import { fetchHolidays } from '@/redux/features/holidays/holidaysSlice'

const HolidaysTable = () => {
  const theme = useTheme()
  const isDark = theme.palette.mode === 'dark'

  const dispatch = useDispatch<AppDispatch>()
  const { holidays } = useSelector((state: RootState) => state.holidays)

  useEffect(() => {
    dispatch(fetchHolidays({ page: 1, limit: 100, keyword: '' }))
  }, [dispatch])

  const today = new Date()

  today.setHours(0, 0, 0, 0)

  const getUpcomingDiffDays = (startDate: any): number | null => {
    const start = new Date(startDate)

    if (isNaN(start.getTime())) return null
    start.setHours(0, 0, 0, 0)
    const diffDays = Math.round((start.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))

    return diffDays >= 0 ? diffDays : null
  }

  const nextUpcomingKey = (holidays || [])
    .map((h, idx) => {
      const diff = getUpcomingDiffDays(h.start_date)

      return diff !== null ? { key: h._id || `${h.title}-${idx}`, diff } : null
    })
    .filter(Boolean)
    .sort((a: any, b: any) => a.diff - b.diff)[0] as { key: string; diff: number } | undefined

  return (
    <Card
      sx={{
        borderRadius: '14px',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden'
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
          gap: 2,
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
              background: isDark ? alpha('#0EA5E9', 0.2) : 'linear-gradient(135deg, #E0F2FE 0%, #BAE6FD 100%)',
              color: isDark ? '#38BDF8' : '#0284C7',
              flexShrink: 0
            }}
          >
            <BeachAccessRoundedIcon fontSize='small' />
          </Box>
          <Box>
            <Typography variant='h6' fontWeight={700} sx={{ lineHeight: 1.2 }}>
              Holiday Schedule
            </Typography>
            <Typography variant='caption' color='text.secondary'>
              Company-wide holiday calendar &amp; upcoming dates
            </Typography>
          </Box>
        </Box>

        <Chip
          icon={<CalendarMonthIcon sx={{ fontSize: '15px !important' }} />}
          label={`${holidays?.length || 0} Total`}
          size='small'
          sx={{
            fontWeight: 700,
            bgcolor: isDark ? alpha('#6366F1', 0.18) : '#EEF2FF',
            color: isDark ? '#A5B4FC' : '#3B2FD9',
            border: '1px solid',
            borderColor: isDark ? alpha('#6366F1', 0.28) : alpha('#3B2FD9', 0.16),
            '& .MuiChip-icon': { color: 'inherit' }
          }}
        />
      </Box>

      {/* Unified Holiday Table */}
      <TableContainer
        sx={{
          flex: 1,
          maxHeight: 380,
          px: 3,
          py: 2.5
        }}
      >
        <Table stickyHeader size='small'>
          <TableHead>
            <TableRow>
              {['#', 'Holiday', 'Days', 'Start Date', 'End Date'].map(head => (
                <TableCell
                  key={head}
                  sx={{
                    fontWeight: 700,
                    fontSize: '0.7rem',
                    letterSpacing: '0.07em',
                    textTransform: 'uppercase',
                    color: 'text.secondary',
                    bgcolor: isDark ? '#172033' : '#F8FAFC',
                    borderBottom: '1px solid',
                    borderColor: 'divider',
                    py: 2.25
                  }}
                >
                  {head}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {holidays?.map((row, index) => {
              const rowKey = row._id || `${row.title}-${index}`
              const diffDays = getUpcomingDiffDays(row.start_date)
              const isNextUpcoming = Boolean(nextUpcomingKey && nextUpcomingKey.key === rowKey)

              const countdownLabel =
                diffDays === 0 ? 'Today' : diffDays === 1 ? 'Tomorrow' : diffDays !== null ? `In ${diffDays}d` : ''

              return (
                <TableRow
                  key={rowKey}
                  sx={{
                    bgcolor: isNextUpcoming
                      ? isDark
                        ? alpha('#6366F1', 0.08)
                        : '#F5F7FF'
                      : 'transparent',
                    transition: 'background-color 0.15s ease',
                    '&:hover': { bgcolor: 'action.hover' }
                  }}
                >
                  <TableCell sx={{ fontWeight: 700, color: 'text.disabled', fontSize: '0.78rem', py: 2.25 }}>
                    {(index + 1).toString().padStart(2, '0')}
                  </TableCell>
                  <TableCell sx={{ py: 2.25 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
                      <Chip
                        label={row.title}
                        size='small'
                        sx={{
                          fontWeight: 600,
                          fontSize: '0.75rem',
                          borderRadius: '8px',
                          bgcolor: isDark ? alpha('#6366F1', 0.18) : '#EEF2FF',
                          color: isDark ? '#A5B4FC' : '#3B2FD9'
                        }}
                      />
                      {isNextUpcoming && countdownLabel && (
                        <Chip
                          label={`Next · ${countdownLabel}`}
                          size='small'
                          sx={{
                            height: 20,
                            fontWeight: 700,
                            fontSize: '0.66rem',
                            bgcolor: isDark ? alpha('#10B981', 0.2) : '#DCFCE7',
                            color: isDark ? '#6EE7B7' : '#15803D'
                          }}
                        />
                      )}
                    </Box>
                  </TableCell>
                  <TableCell sx={{ py: 2.25 }}>
                    <Box
                      sx={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        minWidth: 28,
                        height: 26,
                        px: 1.5,
                        borderRadius: '8px',
                        bgcolor: isDark ? 'rgba(255,255,255,0.1)' : '#0F172A',
                        color: '#FFFFFF',
                        fontWeight: 700,
                        fontSize: '0.75rem'
                      }}
                    >
                      {row.day}
                    </Box>
                  </TableCell>
                  <TableCell sx={{ fontSize: '0.8rem', color: 'text.primary', fontWeight: 500, py: 2.25 }}>
                    {row.start_date instanceof Date ? row.start_date.toLocaleDateString() : String(row.start_date ?? '')}
                  </TableCell>
                  <TableCell sx={{ fontSize: '0.8rem', color: 'text.primary', fontWeight: 500, py: 2.25 }}>
                    {row.end_date instanceof Date ? row.end_date.toLocaleDateString() : String(row.end_date ?? '')}
                  </TableCell>
                </TableRow>
              )
            })}

            {!holidays?.length && (
              <TableRow>
                <TableCell colSpan={5} align='center' sx={{ py: 7, border: 'none' }}>
                  <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
                    <EventAvailableIcon sx={{ fontSize: 38, color: 'text.disabled' }} />
                    <Typography variant='body2' color='text.secondary'>
                      No holidays found
                    </Typography>
                  </Box>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Card>
  )
}

export default HolidaysTable
