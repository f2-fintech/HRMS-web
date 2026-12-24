'use client'

import { useEffect, useState } from 'react'

import Link from 'next/link'

import dayjs from 'dayjs'
import { Box, Card, CardContent, Chip, LinearProgress, Typography, alpha, useTheme } from '@mui/material'
import EventAvailableOutlinedIcon from '@mui/icons-material/EventAvailableOutlined'
import EventBusyOutlinedIcon from '@mui/icons-material/EventBusyOutlined'
import CelebrationOutlinedIcon from '@mui/icons-material/CelebrationOutlined'
import HourglassEmptyOutlinedIcon from '@mui/icons-material/HourglassEmptyOutlined'
import ArrowOutwardRoundedIcon from '@mui/icons-material/ArrowOutwardRounded'

const fmtVal = (val: any) => {
  if (val === null || val === undefined || Number.isNaN(Number(val))) return '[ - ]'
  const num = Number(val)

  return Number.isInteger(num) ? String(num) : num.toFixed(1)
}

const LeaveBalanceCard = () => {
  const theme = useTheme()
  const isDark = theme.palette.mode === 'dark'

  const [quota, setQuota] = useState<number | null>(null)
  const [usedNum, setUsedNum] = useState<number | null>(null)
  const [available, setAvailable] = useState<string>('[ - ]')
  const [used, setUsed] = useState<string>('[ - ]')
  const [festivalLeft, setFestivalLeft] = useState<string>('[ - ]')
  const [pendingCount, setPendingCount] = useState<string>('[ - ]')

  useEffect(() => {
    if (typeof window === 'undefined') return

    const user = JSON.parse(localStorage.getItem('user') || '{}')
    const token = localStorage.getItem('token')
    const employeeId = user?.id
    const company_id = user?.company_id

    if (!employeeId || !token || !company_id) return

    const year = dayjs().format('YYYY')

    const loadBalance = async () => {
      try {
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_APP_URL}/attendence/leave-balance/${employeeId}?year=${year}&force=1`,
          {
            headers: {
              Authorization: `Bearer ${token} ${company_id}`,
              'Content-Type': 'application/json'
            },
            cache: 'no-store'
          }
        )

        if (res.ok) {
          const json = await res.json()

          setAvailable(fmtVal(json?.closing_balance))
          setUsed(fmtVal(json?.total_used))

          if (Number.isFinite(Number(json?.yearly_quota))) {
            setQuota(Number(json.yearly_quota))
          }

          if (Number.isFinite(Number(json?.total_used))) {
            setUsedNum(Number(json.total_used))
          }

          if (Array.isArray(json?.months)) {
            const pendingSum = json.months.reduce((sum: number, m: any) => sum + Number(m?.used_pending || 0), 0)

            setPendingCount(fmtVal(pendingSum))
          }
        }
      } catch {
        // Keep graceful fallback
      }

      try {
        const resFest = await fetch(
          `${process.env.NEXT_PUBLIC_APP_URL}/leaves/festival-summary/${employeeId}?year=${year}`,
          {
            headers: {
              Authorization: `Bearer ${token} ${company_id}`,
              'Content-Type': 'application/json'
            },
            cache: 'no-store'
          }
        )

        if (resFest.ok) {
          const festJson = await resFest.json()

          setFestivalLeft(fmtVal(festJson?.remaining))
        }
      } catch {
        // Keep graceful fallback
      }
    }

    loadBalance()
  }, [])

  const items = [
    {
      label: 'Available balance',
      value: available,
      icon: <EventAvailableOutlinedIcon sx={{ fontSize: 16 }} />,
      color: '#10B981'
    },
    {
      label: 'Used this year',
      value: used,
      icon: <EventBusyOutlinedIcon sx={{ fontSize: 16 }} />,
      color: '#3B2FD9'
    },
    {
      label: 'Festival remaining',
      value: festivalLeft,
      icon: <CelebrationOutlinedIcon sx={{ fontSize: 16 }} />,
      color: '#F59E0B'
    },
    {
      label: 'Pending approvals',
      value: pendingCount,
      icon: <HourglassEmptyOutlinedIcon sx={{ fontSize: 16 }} />,
      color: '#EC4899'
    }
  ]

  const usagePct = quota && quota > 0 && usedNum !== null ? Math.min(100, Math.round((usedNum / quota) * 100)) : 0

  return (
    <Card
      sx={{
        width: '100%',
        height: '100%',
        borderRadius: '14px',
        display: 'flex',
        flexDirection: 'column'
      }}
    >
      <CardContent
        sx={{
          p: 2.25,
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 1.5
        }}
      >
        {/* Header */}
        <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1 }}>
          <Box>
            <Typography variant='subtitle1' fontWeight={700} color='text.primary' lineHeight={1.25}>
              Leave balance
            </Typography>
            <Typography variant='caption' color='text.secondary'>
              Your yearly leave summary
            </Typography>
          </Box>

          <Chip
            label={quota !== null ? `Quota: ${fmtVal(quota)}` : 'Yearly'}
            size='small'
            sx={{
              height: 24,
              fontSize: '0.7rem',
              fontWeight: 700,
              bgcolor: alpha(theme.palette.primary.main, 0.1),
              color: 'primary.main'
            }}
          />
        </Box>

        {/* 2x2 Leave Tiles */}
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 1.25 }}>
          {items.map(item => (
            <Box
              key={item.label}
              sx={{
                px: 1.5,
                py: 1.25,
                borderRadius: '10px',
                bgcolor: isDark ? 'rgba(255,255,255,0.04)' : '#F5F6FA',
                display: 'flex',
                alignItems: 'center',
                gap: 1.25
              }}
            >
              <Box
                sx={{
                  width: 30,
                  height: 30,
                  borderRadius: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  bgcolor: alpha(item.color, 0.12),
                  color: item.color,
                  flexShrink: 0
                }}
              >
                {item.icon}
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant='subtitle1' fontWeight={800} color='text.primary' lineHeight={1.15}>
                  {item.value}
                </Typography>
                <Typography variant='caption' color='text.secondary' display='block' noWrap>
                  {item.label}
                </Typography>
              </Box>
            </Box>
          ))}
        </Box>

        {/* Leave Utilization + Apply Leave Bar */}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
          <Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
              <Typography variant='caption' color='text.secondary' fontWeight={500}>
                Yearly leave usage
              </Typography>
              <Typography variant='caption' color='text.primary' fontWeight={700}>
                {usagePct}% used
              </Typography>
            </Box>
            <LinearProgress
              variant='determinate'
              value={usagePct}
              sx={{
                height: 5,
                borderRadius: '999px',
                bgcolor: isDark ? 'rgba(255,255,255,0.08)' : '#E5E7EB'
              }}
            />
          </Box>

          <Link href='/leaves' style={{ textDecoration: 'none' }}>
            <Box
              sx={{
                px: 1.5,
                py: 1,
                borderRadius: '10px',
                bgcolor: isDark ? 'rgba(255,255,255,0.04)' : '#F5F6FA',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                transition: 'background-color 0.18s ease',
                '&:hover': {
                  bgcolor: alpha(theme.palette.primary.main, 0.1)
                }
              }}
            >
              <Typography variant='caption' fontWeight={700} color='primary.main'>
                Manage &amp; Apply Leave
              </Typography>
              <ArrowOutwardRoundedIcon sx={{ fontSize: 15, color: 'primary.main' }} />
            </Box>
          </Link>
        </Box>
      </CardContent>
    </Card>
  )
}

export default LeaveBalanceCard
