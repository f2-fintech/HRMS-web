'use client'

import React, { useState, useEffect, useCallback } from 'react'

import { useRouter } from 'next/navigation'

import axios from 'axios'
import dayjs from 'dayjs'
import { motion } from 'framer-motion'
import {
  Avatar,
  Box,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  IconButton,
  Tooltip,
  Typography,
  alpha,
  useTheme
} from '@mui/material'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded'
import PersonRoundedIcon from '@mui/icons-material/PersonRounded'
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded'

import AwardForm from '../../components/performer/AwardForm'
import { apiResponse } from '@/utility/apiResponse/employeesResponse'
import { utility } from '@/utility'

type AnyObj = any
const AWARD_TITLE = 'Top Disbursal Performer'

const perfApi = axios.create({
  baseURL: process.env.NEXT_PUBLIC_APP_URL
})

perfApi.interceptors.request.use(config => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('token') || ''

    const companyId =
      localStorage.getItem('company_id') || JSON.parse(localStorage.getItem('user') || '{}')?.company_id || ''

    if (!config.headers) config.headers = {} as any
    if (token) config.headers.Authorization = `Bearer token ${token}`.replace('token ', 'Bearer ')
    if (companyId) config.headers['x-company-id'] = companyId
  }

  return config
})

interface ApprovalPerformer {
  employee: AnyObj | null
  name: string
  designation: string
  amount: number
  date: string
}

const formatINR = (val: any) => {
  if (val === undefined || val === null || String(val).trim() === '') return 'N/A'
  const raw = String(val).trim()

  if (/^\d+(\.\d+)?$/.test(raw)) {
    return Number(raw).toLocaleString('en-IN')
  }

  return raw
}

const parseNum = (val: any) => {
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0

  const cleaned = String(val ?? '')
    .replace(/,/g, '')
    .replace(/[^\d.-]/g, '')
    .trim()

  const parsed = Number(cleaned)

  return Number.isFinite(parsed) ? parsed : 0
}

const formatShortDate = (dateStr?: string) => {
  if (!dateStr) return ''
  const parsed = new Date(dateStr)

  if (Number.isNaN(parsed.getTime())) return ''

  return parsed.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
}

const getInitials = (emp?: AnyObj | null, fallbackName?: string) => {
  if (emp?.first_name || emp?.last_name) {
    return `${(emp.first_name?.[0] || '').toUpperCase()}${(emp.last_name?.[0] || '').toUpperCase()}` || 'NA'
  }

  const parts = String(fallbackName || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)

  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
  }

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase()
  }

  return 'NA'
}

const Award = () => {
  const theme = useTheme()
  const isDark = theme.palette.mode === 'dark'

  const [isFormOpen, setIsFormOpen] = useState(false)
  const [employees, setEmployees] = useState<AnyObj[]>([])
  const [selectedEmployee, setSelectedEmployee] = useState<AnyObj>(null)
  const [amount, setAmount] = useState('')
  const [awardTitle, setAwardTitle] = useState(AWARD_TITLE)
  const [awardData, setAwardData] = useState<AnyObj>(null)
  const [topApproval, setTopApproval] = useState<ApprovalPerformer | null>(null)

  const [userRole, setUserRole] = useState('')
  const [userId, setUserId] = useState<string | null>(null)
  const [userDesg, setUserDesg] = useState<string | null>(null)
  const [loadingAward, setLoadingAward] = useState(false)
  const [loadingApproval, setLoadingApproval] = useState(false)

  const { capitalizeFirstLetter } = utility()
  const router = useRouter()

  const getUserCtx = useCallback(() => {
    const user = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('user') || '{}') : {}
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') || '' : ''

    const company_id =
      (typeof window !== 'undefined' ? localStorage.getItem('company_id') : '') || user?.company_id || ''

    return { user, token, company_id }
  }, [])

  const getAuthHeaders = useCallback(() => {
    const { token, company_id } = getUserCtx()

    return {
      Authorization: `Bearer ${token} ${company_id}`,
      'Content-Type': 'application/json'
    }
  }, [getUserCtx])

  const findEmployeeForPerfRow = useCallback((row: AnyObj, list: AnyObj[]) => {
    if (!row || !list?.length) return null

    const rowEmpId = row?.employee_id || row?.employee?._id || (typeof row?.employee === 'string' ? row.employee : '')
    const rowCode = String(row?.code || '').trim().toLowerCase()
    const rowName = String(row?.employee_name || '').trim().toLowerCase()

    return (
      list.find(e => {
        if (rowEmpId && e?._id === rowEmpId) return true
        const empCode = String(e?.employee_id || e?.employee_code || e?.code || '').trim().toLowerCase()

        if (rowCode && empCode && empCode === rowCode) return true
        const fullName = `${e?.first_name || ''} ${e?.last_name || ''}`.trim().toLowerCase()

        return Boolean(rowName && fullName && fullName === rowName)
      }) || null
    )
  }, [])

  const mapAwardEmployee = useCallback((award: AnyObj, list: AnyObj[]) => {
    if (!award) return award
    const empId = award?.employee?._id || (typeof award?.employee === 'string' ? award.employee : null)

    if (!empId) return award
    const found = list?.find(e => e?._id === empId)

    return found ? { ...award, employee: found } : award
  }, [])

  const fetchEmployees = useCallback(async () => {
    try {
      const employeesData = await apiResponse()
      const list = Array.isArray(employeesData) ? employeesData : []

      setEmployees(list)

      return list
    } catch (e) {
      console.error('fetchEmployees error:', e)
      setEmployees([])

      return []
    }
  }, [])

  const generateFromPerformance = useCallback(
    async (emps?: AnyObj[]) => {
      setLoadingAward(true)

      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/awards/auto/performer/month/top-disbursal`, {
          method: 'POST',
          headers: getAuthHeaders(),
          cache: 'no-store'
        })

        if (!res.ok) {
          const err = await res.json().catch(() => ({}))

          throw new Error(err?.message || 'Auto generate failed')
        }

        const json = await res.json()
        const saved = json?.performerMonth || null

        if (!saved) throw new Error('Invalid response from server')

        const list = emps || employees
        const mapped = mapAwardEmployee(saved, list)

        setAwardData(mapped)
        setAwardTitle(mapped?.awardTitle || AWARD_TITLE)
        setAmount(String(mapped?.amount ?? ''))
      } catch (e: any) {
        console.error('generateFromPerformance error:', e)
        setAwardData(null)
      } finally {
        setLoadingAward(false)
      }
    },
    [employees, getAuthHeaders, mapAwardEmployee]
  )

  const fetchTopApprovalPerformer = useCallback(
    async (emps?: AnyObj[]) => {
      const { company_id } = getUserCtx()

      if (!company_id) return
      setLoadingApproval(true)

      try {
        const list = emps || employees
        const todayStr = dayjs().format('YYYY-MM-DD')

        const fetchByDate = async (dateStr: string) => {
          const res = await perfApi.get('/performance-upload/get-performance', {
            params: { company_id, date: dateStr }
          })

          return Array.isArray(res.data) ? res.data : res.data?.data || []
        }

        let usedDate = todayStr
        let rawRows: AnyObj[] = await fetchByDate(todayStr)

        // Fallback: if today has no data -> jump to latest uploaded date (same as performance-upload/page.tsx)
        if (!rawRows.length) {
          const datesRes = await perfApi.get('/performance-upload/dates', {
            params: { company_id }
          })

          const data = datesRes.data
          const latestDate = data?.latest?.date || (Array.isArray(data) && data.length ? data[0].date : null)

          if (latestDate) {
            const latestStr = dayjs(latestDate).format('YYYY-MM-DD')

            if (latestStr && latestStr !== todayStr) {
              usedDate = latestStr
              rawRows = await fetchByDate(latestStr)
            }
          }
        }

        if (!rawRows.length) {
          setTopApproval(null)

          return
        }

        let bestRow: AnyObj = null
        let bestApproval = -1

        rawRows.forEach((r: AnyObj) => {
          const approvalVal = parseNum(r?.approval ?? r?.approval_amount ?? 0)

          if (!bestRow || approvalVal > bestApproval) {
            bestRow = r
            bestApproval = approvalVal
          }
        })

        if (!bestRow) {
          setTopApproval(null)

          return
        }

        const normalizedBest = {
          ...bestRow,
          code: typeof bestRow?.code === 'string' ? bestRow.code.trim() : (bestRow?.code ?? '').toString().trim()
        }

        const matchedEmp = findEmployeeForPerfRow(normalizedBest, list)

        const displayName = matchedEmp
          ? `${capitalizeFirstLetter(matchedEmp.first_name)} ${capitalizeFirstLetter(matchedEmp.last_name)}`
          : String(normalizedBest?.employee_name || '-')

        setTopApproval({
          employee: matchedEmp,
          name: displayName,
          designation: matchedEmp?.designation || String(normalizedBest?.designation || 'Approval Leader'),
          amount: Math.max(bestApproval, 0),
          date: String(normalizedBest?.date || usedDate)
        })
      } catch (e) {
        console.error('fetchTopApprovalPerformer error:', e)
        setTopApproval(null)
      } finally {
        setLoadingApproval(false)
      }
    },
    [capitalizeFirstLetter, employees, findEmployeeForPerfRow, getUserCtx]
  )

  useEffect(() => {
    const { user } = getUserCtx()

    setUserId(user?.id || null)
    setUserDesg(user?.designation || null)
    setUserRole(String(user?.role || ''))

      ; (async () => {
        const emps = await fetchEmployees()

        await Promise.all([generateFromPerformance(emps), fetchTopApprovalPerformer(emps)])
      })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleFormSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const { company_id } = getUserCtx()

    try {
      let url = `${process.env.NEXT_PUBLIC_APP_URL}/awards/performer/month`
      const method = awardData && awardData._id ? 'PUT' : 'POST'

      if (method === 'PUT') {
        url = `${process.env.NEXT_PUBLIC_APP_URL}/awards/month/performer/${awardData._id}`
      }

      const response = await fetch(url, {
        method,
        headers: getAuthHeaders(),
        body: JSON.stringify({
          employee: selectedEmployee?._id,
          amount,
          awardTitle: awardTitle || AWARD_TITLE,
          approved: amount,
          total: amount,
          company_id
        })
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))

        throw new Error(errorData?.message || 'Failed to save award')
      }

      const emps = employees.length ? employees : await fetchEmployees()

      await Promise.all([generateFromPerformance(emps), fetchTopApprovalPerformer(emps)])

      setSelectedEmployee(null)
      setIsFormOpen(false)
    } catch (error: any) {
      console.error('Error saving award:', error?.message)
      alert(`Error: ${error?.message}`)
    }
  }

  const handleEditClick = () => {
    if (awardData) {
      setSelectedEmployee(awardData.employee)
      setAmount(String(awardData.amount ?? ''))
      setAwardTitle(String(awardData.awardTitle || AWARD_TITLE))
    } else {
      setSelectedEmployee(null)
      setAmount('')
      setAwardTitle(AWARD_TITLE)
    }

    setIsFormOpen(true)
  }

  const handleCloseForm = () => setIsFormOpen(false)

  const handleProfileClick = (id?: string) => {
    if (id) router.push(`/profile/${id}`)
  }

  const canManage = userRole === '1' || userDesg === 'Sr. Operation Manager'
  const emp = awardData?.employee
  const initials = getInitials(emp)
  const formattedAmt = formatINR(awardData?.amount)

  const approvalEmp = topApproval?.employee
  const approvalInitials = getInitials(approvalEmp, topApproval?.name)
  const approvalDateLabel = formatShortDate(topApproval?.date)

  return (
    <Box sx={{ height: '100%' }}>
      <Card
        key={awardData ? awardData._id : 'no-award'}
        sx={{
          height: '100%',
          borderRadius: '14px',
          position: 'relative',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column'
        }}
      >
        {/* Top Accent Strip */}
        <Box
          sx={{
            height: 4,
            width: '100%',
            background: 'linear-gradient(90deg, #F59E0B 0%, #10B981 52%, #3B2FD9 100%)'
          }}
        />

        <CardContent
          sx={{
            px: 4.5,
            pt: 4,
            pb: 4,
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: 3.5
          }}
        >
          {/* Header Row */}
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 2,
              pb: 2.5,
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
                  background: 'linear-gradient(135deg, #FEF3C7 0%, #FDE68A 100%)',
                  color: '#B45309',
                  flexShrink: 0
                }}
              >
                <EmojiEventsRoundedIcon fontSize='small' />
              </Box>
              <Box>
                <Typography
                  variant='overline'
                  sx={{
                    color: 'warning.main',
                    fontWeight: 700,
                    fontSize: '0.68rem',
                    letterSpacing: '0.07em',
                    lineHeight: 1.2,
                    display: 'block'
                  }}
                >
                  Monthly Spotlight
                </Typography>
                <Typography variant='subtitle1' fontWeight={700} color='text.primary' lineHeight={1.25}>
                  {awardData?.awardTitle || AWARD_TITLE} &amp; Top Approval
                </Typography>
              </Box>
            </Box>

            {canManage && (
              <Tooltip title='Edit Disbursal Award' arrow>
                <IconButton
                  size='small'
                  onClick={handleEditClick}
                  sx={{
                    border: '1px solid',
                    borderColor: 'divider',
                    borderRadius: '9px'
                  }}
                >
                  <EditOutlinedIcon sx={{ fontSize: 16 }} />
                </IconButton>
              </Tooltip>
            )}
          </Box>

          {/* Two Full-Height Spotlight Cards Side by Side */}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' },
              gap: 3,
              flex: 1,
              alignItems: 'stretch'
            }}
          >
            {/* 1. Top Disbursal Performer */}
            {loadingAward ? (
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 1.25,
                  p: 2,
                  borderRadius: '12px',
                  bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#F5F6FA',
                  border: '1px solid',
                  borderColor: 'divider'
                }}
              >
                <CircularProgress size={18} />
                <Typography variant='body2' color='text.secondary'>
                  Loading top disbursal...
                </Typography>
              </Box>
            ) : emp ? (
              <Box
                sx={{
                  p: 3.25,
                  borderRadius: '12px',
                  bgcolor: isDark ? 'rgba(99, 102, 241, 0.06)' : '#F5F7FF',
                  border: '1px solid',
                  borderColor: isDark ? alpha('#6366F1', 0.28) : alpha('#3B2FD9', 0.16),
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 2,
                  minWidth: 0
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 0.75, flexWrap: 'wrap' }}>
                  <Chip
                    label='Top Disbursal'
                    size='small'
                    sx={{
                      height: 22,
                      fontSize: '0.68rem',
                      fontWeight: 700,
                      bgcolor: isDark ? alpha('#6366F1', 0.24) : '#E0E7FF',
                      color: isDark ? '#A5B4FC' : '#3730A3'
                    }}
                  />
                  <Chip
                    label={userId === emp._id ? 'You!' : 'Congratulate'}
                    size='small'
                    sx={{
                      height: 22,
                      fontSize: '0.66rem',
                      fontWeight: 700,
                      bgcolor: isDark ? alpha('#F59E0B', 0.22) : '#FEF3C7',
                      color: isDark ? '#FCD34D' : '#B45309'
                    }}
                  />
                </Box>

                <Box
                  sx={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    py: 0.75,
                    minWidth: 0
                  }}
                >
                  <Tooltip title='View Profile' arrow>
                    <Avatar
                      src={emp.image}
                      alt={`${emp.first_name} ${emp.last_name}`}
                      onClick={() => handleProfileClick(emp._id)}
                      sx={{
                        width: 64,
                        height: 64,
                        mb: 1,
                        cursor: 'pointer',
                        border: '3px solid #F59E0B',
                        boxShadow: '0 6px 16px rgba(245, 158, 11, 0.24)',
                        bgcolor: alpha(theme.palette.primary.main, 0.14),
                        color: 'primary.main',
                        fontSize: '1.05rem',
                        fontWeight: 800,
                        transition: 'transform 0.2s ease',
                        '&:hover': { transform: 'scale(1.06)' }
                      }}
                    >
                      {!emp.image && (initials || <PersonRoundedIcon />)}
                    </Avatar>
                  </Tooltip>

                  <Typography
                    variant='subtitle1'
                    fontWeight={800}
                    noWrap
                    onClick={() => handleProfileClick(emp._id)}
                    sx={{
                      width: '100%',
                      color: 'text.primary',
                      cursor: 'pointer',
                      lineHeight: 1.25,
                      '&:hover': { color: 'primary.main' }
                    }}
                  >
                    {capitalizeFirstLetter(emp.first_name)} {capitalizeFirstLetter(emp.last_name)}
                  </Typography>
                  <Typography
                    variant='caption'
                    color='text.secondary'
                    fontWeight={500}
                    noWrap
                    sx={{ width: '100%', mt: 0.25 }}
                  >
                    {emp.designation || 'Top Performer'}
                  </Typography>
                </Box>

                <Box
                  sx={{
                    px: 3,
                    py: 2,
                    borderRadius: '10px',
                    background: 'linear-gradient(135deg, #25208A 0%, #3B2FD9 100%)',
                    color: '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 1
                  }}
                >
                  <Box sx={{ minWidth: 0 }}>
                    <Typography
                      variant='caption'
                      sx={{
                        color: 'rgba(255,255,255,0.78)',
                        fontWeight: 600,
                        fontSize: '0.68rem',
                        display: 'block',
                        lineHeight: 1.15
                      }}
                    >
                      Disbursal Volume
                    </Typography>
                    <Typography variant='h6' sx={{ fontWeight: 800, color: '#FFFFFF', lineHeight: 1.25 }}>
                      ₹{formattedAmt}
                    </Typography>
                  </Box>
                  <motion.img
                    src='/images/pages/trophy.png'
                    alt='trophy'
                    style={{
                      height: 38,
                      width: 'auto',
                      filter: 'drop-shadow(0 3px 8px rgba(0,0,0,0.28))'
                    }}
                    animate={{
                      rotate: [0, -4, 0, 4, 0],
                      transition: { duration: 2.5, repeat: Infinity, ease: 'easeInOut' }
                    }}
                  />
                </Box>
              </Box>
            ) : (
              <Box
                sx={{
                  p: 2,
                  borderRadius: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: 'center',
                  bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#F5F6FA',
                  border: '1px dashed',
                  borderColor: 'divider'
                }}
              >
                <Typography variant='body2' color='text.secondary'>
                  No disbursal award data available
                </Typography>
              </Box>
            )}

            {/* 2. Top Approval Performer */}
            {loadingApproval ? (
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 1.25,
                  p: 2,
                  borderRadius: '12px',
                  bgcolor: isDark ? 'rgba(16, 185, 129, 0.05)' : '#F0FDF4',
                  border: '1px solid',
                  borderColor: 'divider'
                }}
              >
                <CircularProgress size={18} color='success' />
                <Typography variant='body2' color='text.secondary'>
                  Loading top approval...
                </Typography>
              </Box>
            ) : topApproval ? (
              <Box
                sx={{
                  p: 3.25,
                  borderRadius: '12px',
                  bgcolor: isDark ? 'rgba(16, 185, 129, 0.06)' : '#F0FDF4',
                  border: '1px solid',
                  borderColor: isDark ? alpha('#10B981', 0.28) : alpha('#10B981', 0.24),
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 2,
                  minWidth: 0
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 0.75, flexWrap: 'wrap' }}>
                  <Chip
                    label='Top Approval'
                    size='small'
                    sx={{
                      height: 22,
                      fontSize: '0.68rem',
                      fontWeight: 700,
                      bgcolor: isDark ? alpha('#10B981', 0.22) : '#DCFCE7',
                      color: isDark ? '#6EE7B7' : '#15803D'
                    }}
                  />
                  {approvalDateLabel && (
                    <Chip
                      label={approvalDateLabel}
                      size='small'
                      sx={{
                        height: 22,
                        fontSize: '0.66rem',
                        fontWeight: 700,
                        bgcolor: isDark ? 'rgba(255,255,255,0.08)' : '#FFFFFF',
                        color: 'text.secondary',
                        border: '1px solid',
                        borderColor: 'divider'
                      }}
                    />
                  )}
                </Box>

                <Box
                  sx={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    py: 0.75,
                    minWidth: 0
                  }}
                >
                  <Tooltip title={approvalEmp?._id ? 'View Profile' : ''} arrow>
                    <Avatar
                      src={approvalEmp?.image}
                      alt={topApproval.name}
                      onClick={() => handleProfileClick(approvalEmp?._id)}
                      sx={{
                        width: 64,
                        height: 64,
                        mb: 1,
                        cursor: approvalEmp?._id ? 'pointer' : 'default',
                        border: '3px solid #10B981',
                        boxShadow: '0 6px 16px rgba(16, 185, 129, 0.22)',
                        bgcolor: isDark ? alpha('#10B981', 0.2) : '#DCFCE7',
                        color: isDark ? '#6EE7B7' : '#047857',
                        fontSize: '1.05rem',
                        fontWeight: 800,
                        transition: 'transform 0.2s ease',
                        '&:hover': approvalEmp?._id ? { transform: 'scale(1.06)' } : undefined
                      }}
                    >
                      {!approvalEmp?.image && (approvalInitials || <PersonRoundedIcon />)}
                    </Avatar>
                  </Tooltip>

                  <Typography
                    variant='subtitle1'
                    fontWeight={800}
                    noWrap
                    onClick={() => handleProfileClick(approvalEmp?._id)}
                    sx={{
                      width: '100%',
                      color: 'text.primary',
                      cursor: approvalEmp?._id ? 'pointer' : 'default',
                      lineHeight: 1.25,
                      '&:hover': approvalEmp?._id ? { color: 'success.main' } : undefined
                    }}
                  >
                    {topApproval.name}
                  </Typography>
                  <Typography
                    variant='caption'
                    color='text.secondary'
                    fontWeight={500}
                    noWrap
                    sx={{ width: '100%', mt: 0.25 }}
                  >
                    {topApproval.designation}
                  </Typography>
                </Box>

                <Box
                  sx={{
                    px: 3,
                    py: 2,
                    borderRadius: '10px',
                    background: 'linear-gradient(135deg, #065F46 0%, #10B981 100%)',
                    color: '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 1
                  }}
                >
                  <Box sx={{ minWidth: 0 }}>
                    <Typography
                      variant='caption'
                      sx={{
                        color: 'rgba(255,255,255,0.82)',
                        fontWeight: 600,
                        fontSize: '0.68rem',
                        display: 'block',
                        lineHeight: 1.15
                      }}
                    >
                      Approval Volume
                    </Typography>
                    <Typography variant='h6' sx={{ fontWeight: 800, color: '#FFFFFF', lineHeight: 1.25 }}>
                      ₹{formatINR(topApproval.amount)}
                    </Typography>
                  </Box>
                  <Box
                    sx={{
                      width: 36,
                      height: 36,
                      borderRadius: '9px',
                      bgcolor: 'rgba(255,255,255,0.18)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}
                  >
                    <TrendingUpRoundedIcon sx={{ fontSize: 20, color: '#FFFFFF' }} />
                  </Box>
                </Box>
              </Box>
            ) : (
              <Box
                sx={{
                  p: 2,
                  borderRadius: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: 'center',
                  bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#F5F6FA',
                  border: '1px dashed',
                  borderColor: 'divider'
                }}
              >
                <Typography variant='body2' color='text.secondary'>
                  No top approval data available yet
                </Typography>
              </Box>
            )}
          </Box>
        </CardContent>
      </Card>

      {isFormOpen && (
        <AwardForm
          employees={employees}
          selectedEmployee={selectedEmployee}
          setSelectedEmployee={setSelectedEmployee}
          amount={amount}
          setAmount={setAmount}
          awardTitle={awardTitle}
          setAwardTitle={setAwardTitle}
          isEditMode={true}
          onSubmit={handleFormSubmit}
          onClose={handleCloseForm}
        />
      )}
    </Box>
  )
}

export default Award
