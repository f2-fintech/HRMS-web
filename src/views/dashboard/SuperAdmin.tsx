'use client'

import React, { useState, useEffect } from 'react'

import {
  Card,
  CardContent,
  CardHeader,
  Typography,
  Grid,
  Box,
  Chip,
  Skeleton,
  alpha,
  useTheme
} from '@mui/material'
import {
  ResponsiveContainer,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend
} from 'recharts'
import {
  BusinessRounded as BusinessIcon,
  PeopleRounded as PeopleIcon,
  CheckCircleRounded as CheckCircleIcon,
  BarChartRounded as BarChartIcon
} from '@mui/icons-material'

const SuperAdminDashboard = () => {
  const theme = useTheme()
  const isDark = theme.palette.mode === 'dark'

  const [dashboardData, setDashboardData] = useState<any>({
    totalCompanies: 0,
    activeCompanies: 0,
    totalUsers: 0,
    companies: []
  })

  const [revenueData, setRevenueData] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const COLORS = {
    active: '#10B981',
    inactive: '#EF4444',
    enterprise: '#4F46E5',
    professional: '#10B981',
    standard: '#F59E0B'
  }

  const getCurrentTime = () => {
    const hour = new Date().getHours()

    if (hour < 12) return 'Good Morning'
    if (hour < 17) return 'Good Afternoon'
    
return 'Good Evening'
  }

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        const response = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/company/dashboard-stats`)
        const data = await response.json()

        setDashboardData(data)
        setRevenueData([
          { month: 'Jan', Enterprise: 2500, Professional: 1800, Standard: 1200 },
          { month: 'Feb', Enterprise: 2700, Professional: 1900, Standard: 1300 },
          { month: 'Mar', Enterprise: 2900, Professional: 2000, Standard: 1400 },
          { month: 'Apr', Enterprise: 3100, Professional: 2200, Standard: 1500 }
        ])
      } catch (error) {
        console.error('Error fetching data:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  if (loading) {
    return (
      <Grid container spacing={3}>
        {[1, 2, 3].map(item => (
          <Grid item xs={12} md={4} key={item}>
            <Skeleton variant='rounded' height={120} sx={{ borderRadius: '18px' }} />
          </Grid>
        ))}
        <Grid item xs={12}>
          <Skeleton variant='rounded' height={340} sx={{ borderRadius: '18px' }} />
        </Grid>
      </Grid>
    )
  }

  const { totalCompanies, activeCompanies, totalUsers, companies = [] } = dashboardData

  const kpis = [
    {
      label: 'Total Companies',
      value: totalCompanies,
      icon: <BusinessIcon />,
      accent: '#4F46E5',
      note: 'Registered workspaces'
    },
    {
      label: 'Active Companies',
      value: activeCompanies,
      icon: <CheckCircleIcon />,
      accent: '#10B981',
      note: 'Currently active'
    },
    {
      label: 'Total Users',
      value: totalUsers,
      icon: <PeopleIcon />,
      accent: '#0EA5E9',
      note: 'Across all organizations'
    }
  ]

  return (
    <Box>
      <Grid container spacing={3}>
        {/* Welcome Banner */}
        <Grid item xs={12}>
          <Card sx={{ borderRadius: '18px' }}>
            <CardContent sx={{ p: { xs: 2.5, sm: 3.5 } }}>
              <Chip
                label='Super Admin Hub'
                size='small'
                sx={{
                  mb: 1,
                  fontWeight: 700,
                  bgcolor: alpha(theme.palette.primary.main, 0.12),
                  color: 'primary.main'
                }}
              />
              <Typography variant='h4' fontWeight={800} sx={{ letterSpacing: '-0.02em', mb: 0.5 }}>
                {getCurrentTime()}, Admin
              </Typography>
              <Typography variant='body1' color='text.secondary'>
                Welcome to your organization management overview. You currently have{' '}
                <Box component='span' sx={{ color: 'success.main', fontWeight: 700 }}>
                  {activeCompanies}
                </Box>{' '}
                active companies running.
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* KPI Cards */}
        {kpis.map(kpi => (
          <Grid item xs={12} md={4} key={kpi.label}>
            <Card
              sx={{
                borderRadius: '18px',
                transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                '&:hover': {
                  transform: 'translateY(-3px)',
                  boxShadow: isDark
                    ? '0 16px 32px -12px rgba(2, 6, 23, 0.7)'
                    : '0 16px 32px -12px rgba(15, 23, 42, 0.12)'
                }
              }}
            >
              <CardContent sx={{ p: 3, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
                <Box>
                  <Typography variant='body2' color='text.secondary' fontWeight={600}>
                    {kpi.label}
                  </Typography>
                  <Typography variant='h3' fontWeight={800} sx={{ my: 0.5, letterSpacing: '-0.02em' }}>
                    {kpi.value}
                  </Typography>
                  <Typography variant='caption' color='text.secondary'>
                    {kpi.note}
                  </Typography>
                </Box>
                <Box
                  sx={{
                    width: 52,
                    height: 52,
                    borderRadius: '14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    bgcolor: alpha(kpi.accent, 0.12),
                    color: kpi.accent,
                    border: `1px solid ${alpha(kpi.accent, 0.25)}`
                  }}
                >
                  {kpi.icon}
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}

        {/* Company Cards */}
        {companies.map((company: any) => {
          const isActive = company.status === 'Active'

          
return (
            <Grid item xs={12} lg={6} key={company._id}>
              <Card
                sx={{
                  borderRadius: '18px',
                  height: '100%',
                  transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                  '&:hover': {
                    transform: 'translateY(-3px)',
                    boxShadow: isDark
                      ? '0 16px 32px -12px rgba(2, 6, 23, 0.7)'
                      : '0 16px 32px -12px rgba(15, 23, 42, 0.12)'
                  }
                }}
              >
                <CardContent sx={{ p: 3 }}>
                  <Box display='flex' justifyContent='space-between' alignItems='flex-start' gap={2} mb={2.5}>
                    <Box>
                      <Typography variant='h6' fontWeight={800} color='text.primary' sx={{ mb: 0.75 }}>
                        {company.name}
                      </Typography>
                      <Chip
                        label={company.status || 'Inactive'}
                        size='small'
                        sx={{
                          fontWeight: 700,
                          fontSize: '0.72rem',
                          bgcolor: alpha(isActive ? COLORS.active : COLORS.inactive, 0.14),
                          color: isActive ? COLORS.active : COLORS.inactive
                        }}
                      />
                    </Box>

                    <Box textAlign='right'>
                      <Typography variant='caption' color='text.secondary' display='block'>
                        Subscription
                      </Typography>
                      <Chip
                        label={company.subscriptionType || 'N/A'}
                        size='small'
                        sx={{
                          mt: 0.5,
                          fontWeight: 700,
                          bgcolor: alpha(theme.palette.primary.main, 0.12),
                          color: 'primary.main'
                        }}
                      />
                    </Box>
                  </Box>

                  <Box
                    sx={{
                      p: 2,
                      borderRadius: '14px',
                      bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#F8FAFC',
                      border: '1px solid',
                      borderColor: 'divider'
                    }}
                  >
                    <Grid container spacing={2}>
                      <Grid item xs={6}>
                        <Typography variant='caption' color='text.secondary' display='block'>
                          Employees
                        </Typography>
                        <Typography variant='subtitle2' fontWeight={700} color='text.primary'>
                          {company.employeeCount}
                        </Typography>
                      </Grid>
                      <Grid item xs={6}>
                        <Typography variant='caption' color='text.secondary' display='block'>
                          Joining Date
                        </Typography>
                        <Typography variant='subtitle2' fontWeight={700} color='text.primary'>
                          {company.date ? new Date(company.date).toLocaleDateString() : 'N/A'}
                        </Typography>
                      </Grid>
                      <Grid item xs={6}>
                        <Typography variant='caption' color='text.secondary' display='block'>
                          Phone
                        </Typography>
                        <Typography variant='subtitle2' fontWeight={600} color='text.primary' noWrap>
                          {company.phone || 'N/A'}
                        </Typography>
                      </Grid>
                      <Grid item xs={6}>
                        <Typography variant='caption' color='text.secondary' display='block'>
                          Email
                        </Typography>
                        <Typography variant='subtitle2' fontWeight={600} color='text.primary' noWrap>
                          {company.email || 'N/A'}
                        </Typography>
                      </Grid>
                      <Grid item xs={12}>
                        <Typography variant='caption' color='text.secondary' display='block'>
                          Address
                        </Typography>
                        <Typography variant='subtitle2' fontWeight={600} color='text.primary'>
                          {company.address || 'N/A'}
                        </Typography>
                      </Grid>
                    </Grid>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          )
        })}

        {/* Revenue Chart */}
        <Grid item xs={12}>
          <Card sx={{ borderRadius: '18px' }}>
            <CardHeader
              avatar={
                <Box
                  sx={{
                    width: 38,
                    height: 38,
                    borderRadius: '10px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    bgcolor: alpha(theme.palette.primary.main, 0.12),
                    color: 'primary.main'
                  }}
                >
                  <BarChartIcon fontSize='small' />
                </Box>
              }
              title={
                <Typography variant='h6' fontWeight={700}>
                  Revenue by Subscription Type
                </Typography>
              }
              subheader='Monthly comparison across plans'
            />
            <CardContent>
              <Box height={360}>
                <ResponsiveContainer width='100%' height='100%'>
                  <BarChart data={revenueData}>
                    <CartesianGrid strokeDasharray='3 3' stroke={isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'} vertical={false} />
                    <XAxis dataKey='month' stroke={theme.palette.text.secondary} fontSize={12} />
                    <YAxis stroke={theme.palette.text.secondary} fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: theme.palette.background.paper,
                        borderRadius: 12,
                        border: `1px solid ${theme.palette.divider}`,
                        boxShadow: '0 10px 30px rgba(0,0,0,0.12)',
                        color: theme.palette.text.primary
                      }}
                    />
                    <Legend />
                    <Bar dataKey='Enterprise' fill={COLORS.enterprise} radius={[6, 6, 0, 0]} />
                    <Bar dataKey='Professional' fill={COLORS.professional} radius={[6, 6, 0, 0]} />
                    <Bar dataKey='Standard' fill={COLORS.standard} radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  )
}

export default SuperAdminDashboard
