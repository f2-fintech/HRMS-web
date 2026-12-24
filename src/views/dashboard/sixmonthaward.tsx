'use client'

import React, { useState, useEffect } from 'react'

import { useRouter } from 'next/navigation'

import { motion } from 'framer-motion'
import { Avatar, Box, Card, CardContent, Chip, IconButton, Tooltip, Typography, alpha, useTheme } from '@mui/material'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import MilitaryTechRoundedIcon from '@mui/icons-material/MilitaryTechRounded'
import PersonRoundedIcon from '@mui/icons-material/PersonRounded'

import AwardForm from '../../components/performer/AwardForm'
import { apiResponse } from '@/utility/apiResponse/employeesResponse'
import { utility } from '@/utility'

const formatINR = (val: any) => {
  if (val === undefined || val === null || String(val).trim() === '') return 'N/A'
  const raw = String(val).trim()

  if (/^\d+(\.\d+)?$/.test(raw)) {
    return Number(raw).toLocaleString('en-IN')
  }

  return raw
}

const SixMonthAward = () => {
  const theme = useTheme()
  const isDark = theme.palette.mode === 'dark'

  const [isFormOpen, setIsFormOpen] = useState(false)
  const [employees, setEmployees] = useState<any[]>([])
  const [employeeName, setEmployeeName] = useState<any>(null)
  const [amount, setAmount] = useState('')
  const [awardTitle, setAwardTitle] = useState('')
  const [approved, setApproved] = useState('')
  const [total, setTotal] = useState('')
  const [isEditMode, setIsEditMode] = useState(false)
  const [awardData, setAwardData] = useState<any>(null)
  const [userRole, setUserRole] = useState('')
  const [userId, setUserId] = useState<string | null>(null)
  const [userDesg, setUserDesg] = useState<string | null>(null)

  const { capitalizeFirstLetter } = utility()
  const [isMounted, setIsMounted] = useState(false)
  const router = useRouter()

  useEffect(() => {
    setIsMounted(true)
  }, [])

  useEffect(() => {
    const user = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('user') || '{}') : {}

    setUserId(user.id)
    setUserDesg(user.designation)
    setUserRole(user.role)

    const fetchEmployeesAndAwards = async () => {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
      const company_id = user?.company_id || ''

      try {
        const employeesData = await apiResponse()

        setEmployees(employeesData)

        const response = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/awards/sixmonthawards/get`, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token} ${company_id}`,
            'Content-Type': 'application/json'
          }
        })

        if (!response.ok) {
          throw new Error('Failed to fetch award')
        }

        const data = await response.json()

        if (Array.isArray(data) && data.length > 0) {
          const award = data[0]

          award.employee = employeesData.find((emp: any) => emp._id === award.employee?._id) || award.employee
          setAwardData(award)
          setAwardTitle(award.awardTitle || 'Best seller of Last six months')
        } else {
          setAwardData(data)
        }

        setIsEditMode(!!data)
      } catch (error) {
        console.error('Error fetching data:', error)
      }
    }

    fetchEmployeesAndAwards()
  }, [])

  const handleFormSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const { company_id } = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('user') || '{}') : {}
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null

    try {
      let url = `${process.env.NEXT_PUBLIC_APP_URL}/awards/sixmonthawards/performer/month`
      const method = awardData && awardData._id ? 'PUT' : 'POST'

      if (method === 'PUT') {
        url = `${process.env.NEXT_PUBLIC_APP_URL}/awards/sixmonthawards/month/performer/${awardData._id}`
      }

      const response = await fetch(url, {
        method,
        headers: {
          Authorization: `Bearer ${token} ${company_id}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          employee: employeeName?._id,
          amount,
          awardTitle,
          approved,
          total,
          company_id
        })
      })

      if (!response.ok) {
        const errorData = await response.json()

        throw new Error(errorData.message || 'Failed to save award')
      }

      const newAward = await response.json()
      const updatedEmployee = employees.find(emp => emp._id === newAward.employee)

      setAwardData({
        ...newAward,
        employee: updatedEmployee || newAward.employee
      })

      setEmployeeName(null)
      setIsFormOpen(false)
    } catch (error: any) {
      console.error('Error saving award:', error.message)
      alert(`Error: ${error.message}`)
    }
  }

  const handleEditClick = () => {
    setIsEditMode(true)

    if (awardData) {
      setEmployeeName(awardData.employee)
      setAmount(awardData.amount?.toString() || '')
      setAwardTitle(awardData.awardTitle || 'Best seller of Last six month')
      setApproved(awardData.approved?.toString() || '')
      setTotal(awardData.total?.toString() || '')
    }

    setIsFormOpen(true)
  }

  const handleCloseForm = () => {
    setIsFormOpen(false)
    setIsEditMode(false)
  }

  const handleProfileClick = (id: string) => {
    if (isMounted && router) {
      router.push(`/profile/${id}`)
    }
  }

  const canManage =
    userDesg === 'Sr. Operation Manager' ||
    userDesg === 'Asst. Ops Manager' ||
    userDesg === 'Credit Executive' ||
    userDesg === 'Assistant Growth Manager' ||
    userRole === '1'

  const emp = awardData?.employee

  const initials = emp
    ? `${(emp.first_name?.[0] || '').toUpperCase()}${(emp.last_name?.[0] || '').toUpperCase()}`
    : 'NA'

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
            background: 'linear-gradient(90deg, #10B981 0%, #3B2FD9 100%)'
          }}
        />

        <CardContent
          sx={{
            p: 2.25,
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: 1.75
          }}
        >
          {/* Header */}
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
              <Box
                sx={{
                  width: 38,
                  height: 38,
                  borderRadius: '10px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'linear-gradient(135deg, #D1FAE5 0%, #A7F3D0 100%)',
                  color: '#047857'
                }}
              >
                <MilitaryTechRoundedIcon fontSize='small' />
              </Box>
              <Box>
                <Typography
                  variant='overline'
                  sx={{ color: 'success.main', fontWeight: 700, fontSize: '0.68rem', letterSpacing: '0.07em', lineHeight: 1.1, display: 'block' }}
                >
                  Half-Yearly Champion
                </Typography>
                <Typography variant='subtitle1' fontWeight={700} color='text.primary' lineHeight={1.2}>
                  {awardData?.awardTitle || 'Top disbursal, last 6 months'}
                </Typography>
              </Box>
            </Box>

            {canManage && (
              <Tooltip title='Add/Edit Award' arrow>
                <IconButton size='small' onClick={handleEditClick}>
                  <EditOutlinedIcon sx={{ fontSize: 16 }} />
                </IconButton>
              </Tooltip>
            )}
          </Box>

          {/* Winner Spotlight Box */}
          {emp ? (
            <Box
              sx={{
                p: 2,
                borderRadius: '12px',
                bgcolor: isDark ? 'rgba(255,255,255,0.035)' : '#F5F6FA',
                border: '1px solid',
                borderColor: 'divider',
                display: 'flex',
                alignItems: 'center',
                gap: 2
              }}
            >
              <Tooltip title='View Profile' arrow>
                <Avatar
                  src={emp.image}
                  alt={`${emp.first_name} ${emp.last_name}`}
                  onClick={() => handleProfileClick(emp._id)}
                  sx={{
                    width: 60,
                    height: 60,
                    cursor: 'pointer',
                    border: '3px solid #10B981',
                    boxShadow: '0 6px 16px rgba(16, 185, 129, 0.22)',
                    bgcolor: alpha(theme.palette.primary.main, 0.14),
                    color: 'primary.main',
                    fontSize: '1rem',
                    fontWeight: 800,
                    flexShrink: 0,
                    transition: 'transform 0.2s ease',
                    '&:hover': { transform: 'scale(1.05)' }
                  }}
                >
                  {!emp.image && (initials || <PersonRoundedIcon />)}
                </Avatar>
              </Tooltip>

              <Box sx={{ minWidth: 0, flex: 1 }}>
                <Chip
                  label={userId === emp._id ? 'Congratulations!' : 'Congratulate'}
                  size='small'
                  sx={{
                    mb: 0.6,
                    height: 22,
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    bgcolor: isDark ? alpha('#10B981', 0.18) : '#DCFCE7',
                    color: isDark ? '#6EE7B7' : '#15803D'
                  }}
                />
                <Typography
                  variant='h6'
                  fontWeight={800}
                  noWrap
                  onClick={() => handleProfileClick(emp._id)}
                  sx={{ color: 'text.primary', cursor: 'pointer', lineHeight: 1.2, '&:hover': { color: 'primary.main' } }}
                >
                  {capitalizeFirstLetter(emp.first_name)} {capitalizeFirstLetter(emp.last_name)}
                </Typography>
                <Typography variant='caption' color='text.secondary' fontWeight={500} noWrap display='block'>
                  {emp.designation || 'Top Performer'}
                </Typography>
              </Box>
            </Box>
          ) : (
            <Box
              sx={{
                p: 2.5,
                borderRadius: '12px',
                textAlign: 'center',
                bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#F5F6FA'
              }}
            >
              <Typography variant='body2' color='text.secondary'>
                No award data available
              </Typography>
            </Box>
          )}

          {/* Achievement Highlight Banner with Trophy */}
          <Box
            sx={{
              px: 2.25,
              py: 1.75,
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #065F46 0%, #0EA5E9 100%)',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1.5
            }}
          >
            <Box>
              <Typography variant='caption' sx={{ color: 'rgba(255,255,255,0.82)', fontWeight: 600, display: 'block' }}>
                6-month achievement
              </Typography>
              <Typography variant='h5' fontWeight={800} sx={{ color: '#FFFFFF', letterSpacing: '-0.02em', lineHeight: 1.2 }}>
                ₹{formatINR(awardData?.amount)}
              </Typography>
              {(awardData?.approved || awardData?.total) && (
                <Typography variant='caption' sx={{ color: '#D1FAE5', fontWeight: 600, display: 'block', mt: 0.25 }}>
                  {awardData?.approved ? `Approved: ₹${formatINR(awardData.approved)}` : ''}
                  {awardData?.approved && awardData?.total ? ' · ' : ''}
                  {awardData?.total ? `Total: ₹${formatINR(awardData.total)}` : ''}
                </Typography>
              )}
            </Box>

            <motion.img
              src='/images/pages/trophy.png'
              alt='trophy'
              style={{
                height: 54,
                width: 'auto',
                filter: 'drop-shadow(0 4px 10px rgba(0,0,0,0.28))'
              }}
              animate={{
                rotate: [0, -4, 0, 4, 0],
                transition: { duration: 2.5, repeat: Infinity, ease: 'easeInOut' }
              }}
            />
          </Box>
        </CardContent>
      </Card>

      {isFormOpen && (
        <AwardForm
          employees={employees}
          selectedEmployee={employeeName}
          setSelectedEmployee={setEmployeeName}
          amount={amount}
          setAmount={setAmount}
          awardTitle={awardTitle}
          setAwardTitle={setAwardTitle}
          approved={approved}
          setApproved={setApproved}
          total={total}
          setTotal={setTotal}
          isEditMode={isEditMode}
          onSubmit={handleFormSubmit}
          onClose={handleCloseForm}
        />
      )}
    </Box>
  )
}

export default SixMonthAward
