'use client'

import React, { useEffect, useState } from 'react'

import { useDispatch, useSelector } from 'react-redux'
import { Avatar, Box, Card, CardContent, Chip, Divider, IconButton, Tooltip, Typography, alpha, useTheme } from '@mui/material'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'

import { utility } from '@/utility'
import { apiResponse } from '@/utility/apiResponse/employeesResponse'
import { fetchAwards, addAward } from '@/redux/features/performer/performereSlice'
import type { AppDispatch, RootState } from '@/redux/store'
import AwardForm from '@/components/performer/AwardForm'
import useRouterWithMount from '@/utility/useRouterWithMount'

interface Employee {
  _id: string
  first_name: string
  last_name: string
  designation: string
  location: string
  image?: string
}

interface AwardItem {
  _id: string
  employee: Employee | string
  amount: number
  awardTitle: string
  approved?: string | number
  total?: string | number
}

interface User {
  id: string
  designation: string
  role: string
}

const parseAmount = (val: any): number => {
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0
  const raw = String(val ?? '').trim()

  if (!raw) return 0
  const cleaned = raw.replace(/,/g, '').replace(/[^\d.-]/g, '')
  const num = Number(cleaned)

  return Number.isFinite(num) ? num : 0
}

const formatINR = (val: any) => {
  if (val === undefined || val === null || String(val).trim() === '') return 'N/A'
  const raw = String(val).trim()
  const numeric = parseAmount(raw)

  if (/^[\d,.\s₹]+$/.test(raw) && numeric >= 0) {
    return numeric.toLocaleString('en-IN')
  }

  return raw
}

const LocationWisePerformer = () => {
  const theme = useTheme()
  const isDark = theme.palette.mode === 'dark'

  const dispatch: AppDispatch = useDispatch()
  const { awards } = useSelector((state: RootState) => state.awards)

  const sortedAwards = [...awards].sort((a: any, b: any) => parseAmount(b?.amount) - parseAmount(a?.amount))

  const [selectedAwardId, setSelectedAwardId] = useState<string | null>(null)
  const [isEditMode, setIsEditMode] = useState(false)
  const [employees, setEmployees] = useState<Employee[]>([])
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null)
  const [amount, setAmount] = useState<string>('')
  const [awardTitle, setAwardTitle] = useState('')
  const [approved, setApproved] = useState('')
  const [total, setTotal] = useState('')
  const [user, setUser] = useState<User | null>(null)

  const { navigateToProfile } = useRouterWithMount()
  const { capitalizeFirstLetter } = utility()

  useEffect(() => {
    const storedUser = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('user') || '{}') : {}

    setUser(storedUser)

    const fetchEmployees = async () => {
      try {
        const data = await apiResponse()

        setEmployees(data)
      } catch (error) {
        console.error('Error fetching employees:', error)
      }
    }

    fetchEmployees()
    dispatch(fetchAwards())
  }, [dispatch])

  const handleMenuClick = (award: AwardItem) => {
    setSelectedAwardId(award._id)
    setIsEditMode(true)

    const employeeId = typeof award.employee === 'string' ? award.employee : award.employee?._id
    const employee = employees.find(emp => emp._id === employeeId)

    setSelectedEmployee(employee || null)
    setAmount(award.amount !== null && award.amount !== undefined ? award.amount.toString() : '')
    setAwardTitle(award.awardTitle || '')
    setApproved(award.approved !== undefined && award.approved !== null ? String(award.approved) : '')
    setTotal(award.total !== undefined && award.total !== null ? String(award.total) : '')
  }

  const handleFormSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    try {
      const editingAward = selectedAwardId ? awards.find(a => a._id === selectedAwardId) : null
      const isEdit = Boolean(editingAward)

      const url = isEdit
        ? `${process.env.NEXT_PUBLIC_APP_URL}/awards/${editingAward!._id}`
        : `${process.env.NEXT_PUBLIC_APP_URL}/awards`

      const method = isEdit ? 'PUT' : 'POST'

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employee: selectedEmployee ? selectedEmployee._id : '',
          amount,
          awardTitle,
          approved,
          total
        })
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const newAward = await response.json()

      if (isEdit) {
        dispatch(fetchAwards())
      } else {
        dispatch(addAward({ ...newAward, employee: selectedEmployee }))
      }
    } catch (error) {
      console.error('Error saving award:', error)
    }

    setSelectedAwardId(null)
    setIsEditMode(false)
  }

  const handleCloseForm = () => {
    setSelectedAwardId(null)
    setIsEditMode(false)
  }

  const canManage =
    [
      'Asst. Ops Manager',
      'Sr. Operation Manager',
      'Credit Executive',
      'Assistant Growth',
      'Assistant Growth Manager'
    ].includes(user?.designation?.trim() || '') || Number(user?.role) === 1

  const activeAwards = sortedAwards.filter(Boolean)
  const maxAmount = Math.max(...activeAwards.map((a: any) => parseAmount(a?.amount)), 0)
  const currentMonthLabel = new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' })

  const getRankStyle = (index: number) => {
    if (index === 0) {
      return {
        bgcolor: isDark ? alpha('#F59E0B', 0.24) : '#FEF08A',
        color: isDark ? '#FCD34D' : '#92400E'
      }
    }

    if (index === 1) {
      return {
        bgcolor: isDark ? 'rgba(148, 163, 184, 0.22)' : '#E2E8F0',
        color: isDark ? '#CBD5E1' : '#475569'
      }
    }

    if (index === 2) {
      return {
        bgcolor: isDark ? alpha('#F97316', 0.22) : '#FFEDD5',
        color: isDark ? '#FDBA74' : '#C2410C'
      }
    }

    return {
      bgcolor: isDark ? 'rgba(255,255,255,0.08)' : '#F1F5F9',
      color: 'text.secondary'
    }
  }

  return (
    <Card
      sx={{
        borderRadius: '14px',
        height: '100%',
        display: 'flex',
        flexDirection: 'column'
      }}
    >
      <CardContent sx={{ px: 5, pt: 4.5, pb: 4, flex: 1, display: 'flex', flexDirection: 'column', gap: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 2 }}>
          <Box>
            <Typography variant='h6' fontWeight={700} color='text.primary' lineHeight={1.25}>
              Location top performers
            </Typography>
            <Typography variant='caption' color='text.secondary' sx={{ display: 'block', mt: 0.5 }}>
              Branch-wise disbursal leaders · sorted by amount
            </Typography>
          </Box>

          <Chip
            label={currentMonthLabel}
            size='small'
            sx={{
              height: 26,
              fontSize: '0.72rem',
              fontWeight: 700,
              borderRadius: '999px',
              bgcolor: isDark ? alpha('#6366F1', 0.18) : '#EEF2FF',
              color: isDark ? '#A5B4FC' : '#3B2FD9',
              border: '1px solid',
              borderColor: isDark ? alpha('#6366F1', 0.3) : alpha('#3B2FD9', 0.16)
            }}
          />
        </Box>

        {activeAwards.length === 0 ? (
          <Typography variant='body2' color='text.secondary' sx={{ py: 4, textAlign: 'center' }}>
            No location performer awards available yet.
          </Typography>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'space-around' }}>
            {activeAwards.map((award: any, index: number) => {
              const emp = typeof award.employee !== 'string' ? award.employee : null
              const awardAmt = parseAmount(award?.amount)

              const progressPct =
                maxAmount > 0
                  ? Math.min(100, Math.max(Math.round((awardAmt / maxAmount) * 100), 15))
                  : Math.max(35, 100 - index * 18)

              const rankStyle = getRankStyle(index)

              const initials = emp
                ? `${(emp.first_name?.[0] || '').toUpperCase()}${(emp.last_name?.[0] || '').toUpperCase()}`
                : 'NA'

              return (
                <Box key={award._id || index}>
                  {index > 0 && <Divider sx={{ borderColor: 'divider' }} />}
                  <Box
                    sx={{
                      py: 2.75,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 2.5
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5, minWidth: 0, flex: 1 }}>
                      <Box
                        sx={{
                          width: 28,
                          height: 28,
                          borderRadius: '50%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          bgcolor: rankStyle.bgcolor,
                          color: rankStyle.color,
                          fontSize: '0.76rem',
                          fontWeight: 800,
                          flexShrink: 0
                        }}
                      >
                        {index + 1}
                      </Box>

                      <Tooltip title='View Profile' arrow>
                        <Avatar
                          src={emp?.image}
                          alt={emp ? `${emp.first_name} ${emp.last_name}` : 'Performer'}
                          onClick={() => emp?._id && navigateToProfile(emp._id)}
                          sx={{
                            width: 42,
                            height: 42,
                            flexShrink: 0,
                            cursor: emp?._id ? 'pointer' : 'default',
                            background: emp?.image ? undefined : 'linear-gradient(135deg, #FB923C 0%, #EA580C 100%)',
                            color: '#FFFFFF',
                            fontSize: '0.82rem',
                            fontWeight: 800,
                            boxShadow: '0 4px 10px rgba(234, 88, 12, 0.22)'
                          }}
                        >
                          {!emp?.image && initials}
                        </Avatar>
                      </Tooltip>

                      <Box sx={{ minWidth: 0, flex: 1 }}>
                        <Typography
                          variant='subtitle2'
                          fontWeight={700}
                          noWrap
                          onClick={() => emp?._id && navigateToProfile(emp._id)}
                          sx={{
                            color: 'text.primary',
                            cursor: emp?._id ? 'pointer' : 'default',
                            lineHeight: 1.25,
                            '&:hover': { color: emp?._id ? 'primary.main' : 'text.primary' }
                          }}
                        >
                          {emp
                            ? `${capitalizeFirstLetter(emp.first_name || '')} ${capitalizeFirstLetter(emp.last_name || '')}`
                            : 'No Award Data'}
                        </Typography>
                        <Typography variant='caption' color='text.secondary' noWrap display='block' sx={{ mt: 0.25 }}>
                          {[emp?.designation, emp?.location].filter(Boolean).join(', ') || '—'}
                        </Typography>

                        {/* Proportional Progress Bar */}
                        <Box
                          sx={{
                            mt: 1.5,
                            height: 5,
                            width: '100%',
                            borderRadius: '999px',
                            bgcolor: isDark ? 'rgba(99, 102, 241, 0.16)' : '#EEF2FF',
                            overflow: 'hidden'
                          }}
                        >
                          <Box
                            sx={{
                              height: '100%',
                              width: `${progressPct}%`,
                              borderRadius: '999px',
                              background: isDark
                                ? 'linear-gradient(90deg, #6366F1 0%, #818CF8 100%)'
                                : 'linear-gradient(90deg, #3B2FD9 0%, #4F46E5 100%)',
                              transition: 'width 0.4s ease'
                            }}
                          />
                        </Box>
                      </Box>
                    </Box>

                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
                      <Typography
                        variant='subtitle1'
                        fontWeight={800}
                        sx={{
                          color: isDark ? '#818CF8' : '#3B2FD9',
                          fontVariantNumeric: 'tabular-nums'
                        }}
                      >
                        ₹{formatINR(award?.amount)}
                      </Typography>

                      {canManage && (
                        <Tooltip title='Edit Performer' arrow>
                          <IconButton size='small' onClick={() => handleMenuClick(award)}>
                            <EditOutlinedIcon sx={{ fontSize: 15 }} />
                          </IconButton>
                        </Tooltip>
                      )}
                    </Box>
                  </Box>
                </Box>
              )
            })}
          </Box>
        )}
      </CardContent>

      {selectedAwardId !== null && (
        <AwardForm
          employees={employees}
          selectedEmployee={selectedEmployee}
          amount={amount}
          awardTitle={awardTitle}
          setAwardTitle={setAwardTitle}
          approved={approved}
          setApproved={setApproved}
          total={total}
          setTotal={setTotal}
          isEditMode={isEditMode}
          onSubmit={handleFormSubmit}
          onClose={handleCloseForm}
          setSelectedEmployee={setSelectedEmployee}
          setAmount={setAmount}
        />
      )}
    </Card>
  )
}

export default LocationWisePerformer
