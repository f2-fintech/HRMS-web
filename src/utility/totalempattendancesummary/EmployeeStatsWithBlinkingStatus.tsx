import React, { useEffect, useState } from 'react'
import dayjs from 'dayjs'
import {
  Box,
  Typography,
  Grid,
  Paper,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  Collapse,
  CircularProgress,
  TextField
} from '@mui/material'
import { styled, keyframes } from '@mui/material/styles'
import PeopleAltIcon from '@mui/icons-material/PeopleAlt'
import WorkIcon from '@mui/icons-material/Work'
import SchoolIcon from '@mui/icons-material/School'
import HandshakeIcon from '@mui/icons-material/Handshake'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import CloseIcon from '@mui/icons-material/Close'
import LocationOnIcon from '@mui/icons-material/LocationOn'
import Loader from '@/components/loader/loader'
import LocationCard from './LocationCard'
import DownloadIcon from "@mui/icons-material/Download";
import { Button } from "@mui/material";
// ─── Types ───────────────────────────────────────────────────────────────────

interface LocationItem {
  _id: string
  Present: number
  Absent: number
  On_Leave: number
  On_Half: number
  On_Field: number
  On_Wfh: number
  totalEmployeesToday: number
}

type PunchGroupKey = 'onTime' | 'grace' | 'late' | 'halfday' | 'none'

// ─── Animations ──────────────────────────────────────────────────────────────

const fadeUp = keyframes`
  from { opacity: 0; transform: translateY(10px); }
  to   { opacity: 1; transform: translateY(0); }
`

const pulse = keyframes`
  0%, 100% { opacity: 1; }
  50%       { opacity: 0.6; }
`

// ─── Styled Components ────────────────────────────────────────────────────────

const DashboardWrapper = styled(Box)({
  fontFamily: `'DM Sans', 'Segoe UI', sans-serif`,
  padding: '24px',
})

const HeaderCard = styled(Paper)({
  borderRadius: '20px',
  padding: '28px 32px',
  marginBottom: '20px',
  background: '#ffffff',
  border: '1px solid #e8eaf0',
  boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
  animation: `${fadeUp} 0.4s ease both`,
})

const TotalBadge = styled(Box)({
  background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
  borderRadius: '16px',
  padding: '16px 20px',
  display: 'flex',
  alignItems: 'center',
  gap: '14px',
  minWidth: '200px',
})

const CategoryChip = styled(Paper)<{ chipcolor: string }>(({ chipcolor }) => ({
  borderRadius: '16px',
  padding: '16px 20px',
  display: 'flex',
  alignItems: 'center',
  gap: '14px',
  background: chipcolor,
  cursor: 'pointer',
  transition: 'transform 0.18s ease, box-shadow 0.18s ease',
  boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
  '&:hover': {
    transform: 'translateY(-3px)',
    boxShadow: '0 6px 20px rgba(0,0,0,0.14)',
  },
}))

const IconCircle = styled(Box)({
  width: 42,
  height: 42,
  borderRadius: '50%',
  background: 'rgba(255,255,255,0.2)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
})

const StatusCard = styled(Paper)<{ cardcolor: string; delay?: number }>(({ cardcolor, delay = 0 }) => ({
  borderRadius: '18px',
  padding: '20px 22px',
  background: cardcolor,
  cursor: 'pointer',
  transition: 'transform 0.18s ease, box-shadow 0.18s ease',
  boxShadow: '0 2px 10px rgba(0,0,0,0.08)',
  animation: `${fadeUp} 0.4s ease ${delay}ms both`,
  '&:hover': {
    transform: 'translateY(-4px)',
    boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
  },
}))

const StatusNumber = styled(Typography)({
  fontSize: '2.2rem',
  fontWeight: 700,
  color: 'white',
  lineHeight: 1.1,
  letterSpacing: '-0.5px',
})

const ExpandButton = styled(IconButton)<{ expanded: boolean }>(({ expanded }) => ({
  background: '#f1f3f9',
  borderRadius: '10px',
  padding: '8px',
  transition: 'background 0.2s ease',
  '& .MuiSvgIcon-root': {
    transition: 'transform 0.3s ease',
    transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
  },
  '&:hover': {
    background: '#e2e6f3',
  },
}))

const EmployeeRow = styled(Box)({
  display: 'flex',
  alignItems: 'center',
  gap: '10px',
  padding: '8px 0',
  borderBottom: '1px solid #f1f3f9',
  '&:last-child': {
    borderBottom: 'none',
  },
})

const GroupHeader = styled(Box)<{ groupcolor: string; groupbg: string; groupborder: string }>(
  ({ groupcolor, groupbg, groupborder }) => ({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    background: groupbg,
    border: `1px solid ${groupborder}`,
    borderRadius: '10px',
    padding: '8px 12px',
    marginTop: '16px',
    marginBottom: '4px',
    '&:first-of-type': {
      marginTop: 0,
    },
    '& .dot': {
      width: 8,
      height: 8,
      borderRadius: '50%',
      background: groupcolor,
      display: 'inline-block',
      marginRight: '8px',
    },
  })
)

const Avatar = styled(Box)<{ bgcolor: string }>(({ bgcolor }) => ({
  width: 44,
  height: 44,
  borderRadius: '50%',
  background: bgcolor,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: '15px',
  fontWeight: 600,
  color: 'white',
  flexShrink: 0,
  overflow: 'hidden',
  '& img': {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
  },
}))

const avatarColors = [
  '#6366f1', '#10b981', '#f59e0b', '#ef4444',
  '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6',
]

const getInitials = (first: string, last: string) =>
  `${first?.[0] || ''}${last?.[0] || ''}`.toUpperCase()

const getAvatarColor = (name: string) =>
  avatarColors[(name?.charCodeAt(0) || 0) % avatarColors.length]


const PUNCH_GROUPS: Record<
  Exclude<PunchGroupKey, 'none'>,
  { label: string; color: string; bg: string; border: string }
> = {
  onTime: { label: 'Before 10:00 AM', color: '#22c55e', bg: '#ecfdf5', border: '#a7f3d0' },
  grace: { label: '10:00 – 10:15 AM', color: '#f59e0b', bg: '#fffbeb', border: '#fde68a' },
  late: { label: 'After 10:15 AM', color: '#ef4444', bg: '#fef2f2', border: '#fecaca' },
  halfday: { label: 'After 01:15 PM', color: '#ef4444', bg: '#fef2f2', border: '#fecaca' },

}

const NONE_GROUP = { label: 'No Punch Recorded', color: '#94a3b8', bg: '#f8fafc', border: '#e2e8f0' }


const EmployeeAttendanceStatus: React.FC = () => {
  const [employeeCounts, setEmployeeCounts] = useState<any>({
    totalEmployees: 0,
    totalInterns: 0,
    totalChannelPartners: 0,
    presentEmployees: 0,
    absentEmployees: 0,
    presentInterns: 0,
    absentInterns: 0,
    presentChannelPartners: 0,
    absentChannelPartners: 0,
    employeeList: [],
    internList: [],
    channelPartnerList: [],
  })

  const [attendanceCountsByLocation, setAttendanceCountsByLocation] = useState<LocationItem[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [selectedEmployees, setSelectedEmployees] = useState<any[]>([])
  const [dialogOpen, setDialogOpen] = useState<boolean>(false)
  const [dialogLoading, setDialogLoading] = useState<boolean>(false)
  const [dialogTitle, setDialogTitle] = useState<string>('')
  const [accClicked, setAccClicked] = useState<boolean>(false)

  const todayYmd = dayjs().format('YYYY-MM-DD')
  const [selectedDate, setSelectedDate] = useState<string>(todayYmd)
  const [dialogQuery, setDialogQuery] = useState<
    | { kind: 'status'; status: string; location?: string }
    | { kind: 'notMarked' }
    | { kind: 'category'; list: any[]; filterType?: 'present' | 'absent' | 'all' }
    | null
  >(null)

  const [punchMap, setPunchMap] = useState<
    Record<string, { punchIn: string | null; punchOut: string | null; isPunchedIn: boolean }>
  >({})
  const [breakMap, setBreakMap] = useState<
    Record<string, { totalBreaks: number; totalBreakMinutes: number; isOnBreak: boolean; activeBreakType?: string }>
  >({})

  let token: string | null = null
  let company_id: string | null = null

  if (typeof window !== 'undefined') {
    const user = localStorage.getItem('user')
    if (user) {
      const parsedUser = JSON.parse(user)
      company_id = parsedUser?.company_id || null
    }
    token = localStorage.getItem('token')
  }

  const fetchAttendanceForDate = async (
    targetDate: string,
    query: { kind: 'status'; status: string; location?: string } | { kind: 'notMarked' }
  ) => {
    const headers = {
      Authorization: `Bearer ${token} ${company_id}`,
      'Content-Type': 'application/json',
    }

    // Use existing fast endpoints for today
    if (targetDate === todayYmd) {
      if (query.kind === 'notMarked') {
        const res = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/attendence/not-marked-today`, { method: 'GET', headers })
        const data = await res.json()
        return Array.isArray(data) ? data : []
      }
      if (query.location) {
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_APP_URL}/attendence/attendenceByStatus?status=${encodeURIComponent(query.status)}&location=${encodeURIComponent(query.location)}`,
          { method: 'GET', headers }
        )
        const data = await res.json()
        return Array.isArray(data) ? data : []
      }
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_APP_URL}/attendence/byStatusOnly?status=${encodeURIComponent(query.status)}`,
        { method: 'GET', headers }
      )
      const data = await res.json()
      return Array.isArray(data) ? data : []
    }

    // Historical date: read from /attendence/get for that month/year and filter by exact date
    const dObj = dayjs(targetDate)
    const m = dObj.month() + 1
    const y = dObj.year()
    const locParam = query.kind === 'status' && query.location ? encodeURIComponent(query.location) : ''
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_APP_URL}/attendence/get?month=${m}&year=${y}&page=1&limit=10000&keyword=&location=${locParam}`,
      { method: 'GET', headers }
    )
    const json = await res.json()
    const allRows = Array.isArray(json?.attendances) ? json.attendances : Array.isArray(json) ? json : []
    const dayRows = allRows.filter((row: any) => {
      if (!row?.date) return false
      return dayjs(row.date).format('YYYY-MM-DD') === targetDate
    })

    if (query.kind === 'notMarked') {
      const markedIds = new Set(
        dayRows.map((r: any) => String(typeof r?.employee === 'string' ? r.employee : r?.employee?._id || ''))
      )
      const allActive = [
        ...(Array.isArray(employeeCounts.employeeList) ? employeeCounts.employeeList : []),
        ...(Array.isArray(employeeCounts.internList) ? employeeCounts.internList : []),
        ...(Array.isArray(employeeCounts.channelPartnerList) ? employeeCounts.channelPartnerList : []),
      ]
      return allActive.filter((emp: any) => emp?._id && !markedIds.has(String(emp._id)))
    }

    const wantedStatus = query.status.toLowerCase()
    return dayRows.filter((r: any) => {
      const st = String(r?.status || '').toLowerCase()
      if (wantedStatus === 'present') return st === 'present' || st.includes('wfh') || st.includes('field')
      return st === wantedStatus
    })
  }

  const handleOpenList = (title: string, list: any[], filterType?: 'present' | 'absent' | 'all') => {
    setDialogTitle(title)
    setSelectedDate(todayYmd)
    setDialogQuery({ kind: 'category', list: Array.isArray(list) ? list : [], filterType })
    let filteredList = Array.isArray(list) ? list : []

    if (filterType === 'present') {
      filteredList = filteredList.filter((e) => e.isPresent === true)
    } else if (filterType === 'absent') {
      filteredList = filteredList.filter((e) => e.isPresent === false)
    }

    setSelectedEmployees(filteredList)
    setDialogOpen(true)
  }

  const handleStatusClickGlobal = async (status: string, label: string) => {
    const query = { kind: 'status' as const, status }
    try {
      setDialogTitle(label)
      setSelectedDate(todayYmd)
      setDialogQuery(query)
      setDialogLoading(true)
      setDialogOpen(true)
      setSelectedEmployees([])
      const data = await fetchAttendanceForDate(todayYmd, query)
      setSelectedEmployees(data)
    } catch (error) {
      console.error(error)
    } finally {
      setDialogLoading(false)
    }
  }

  const handleNotMarkedClick = async () => {
    const query = { kind: 'notMarked' as const }
    try {
      setDialogTitle("Not Marked Employees")
      setSelectedDate(todayYmd)
      setDialogQuery(query)
      setDialogLoading(true)
      setDialogOpen(true)
      setSelectedEmployees([])
      const data = await fetchAttendanceForDate(todayYmd, query)
      setSelectedEmployees(data)
    } catch (error) {
      console.error(error)
    } finally {
      setDialogLoading(false)
    }
  }

  const handleStatusClick = async (status: string, location: string) => {
    const query = { kind: 'status' as const, status, location }
    try {
      setDialogTitle(`${status} — ${location}`)
      setSelectedDate(todayYmd)
      setDialogQuery(query)
      setDialogLoading(true)
      setDialogOpen(true)
      setSelectedEmployees([])
      const employeesData = await fetchAttendanceForDate(todayYmd, query)
      setSelectedEmployees(employeesData)
    } catch (error) {
      console.error(error)
    } finally {
      setDialogLoading(false)
    }
  }

  useEffect(() => {
    const fetchEmployeeCategoryCounts = async () => {
      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_APP_URL}/employees/employee-category-count`,
          {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${token} ${company_id}`,
              'Content-Type': 'application/json',
            },
          }
        )
        const data = await response.json()
        setEmployeeCounts(data)
      } catch (error) {
        console.error(error)
      }
    }
    fetchEmployeeCategoryCounts()
  }, [])

  useEffect(() => {
    const fetchAttendanceCounts = async () => {
      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_APP_URL}/attendence/location-counts`,
          {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${token} ${company_id}`,
              'Content-Type': 'application/json',
            },
          }
        )
        const data = await response.json()
        setAttendanceCountsByLocation(Array.isArray(data) ? data : [])
        setLoading(false)
      } catch (error) {
        console.error(error)
        setLoading(false)
      }
    }
    fetchAttendanceCounts()
  }, [])

  const formatBreakDuration = (mins: number) => {
    const m = Math.max(0, Math.round(Number(mins) || 0))
    if (m === 0) return '0m'
    if (m < 60) return `${m}m`
    const h = Math.floor(m / 60)
    const rem = m % 60
    return rem > 0 ? `${h}h ${rem}m` : `${h}h`
  }

  const fetchPunchesAndBreaksForDate = async (targetDate: string) => {
    if (!token || !company_id) return
    const isToday = targetDate === todayYmd
    const headers = {
      Authorization: `Bearer ${token} ${company_id}`,
      'Content-Type': 'application/json',
    }

    try {
      const [punchRes, breakCountRes, activeBreakRes] = await Promise.all([
        fetch(`${process.env.NEXT_PUBLIC_APP_URL}/punch/punches/date/${targetDate}`, { method: 'GET', headers }),
        fetch(`${process.env.NEXT_PUBLIC_APP_URL}/breaksheet/break-count?date=${targetDate}`, { method: 'GET', headers }).catch(() => null),
        isToday
          ? fetch(
              `${process.env.NEXT_PUBLIC_APP_URL}/breaksheet/active-breaks?companyId=${encodeURIComponent(company_id)}&date=${targetDate}`,
              { method: 'GET', headers }
            ).catch(() => null)
          : Promise.resolve(null),
      ])

      const punchData = await punchRes.json()
      const punchList = Array.isArray(punchData) ? punchData : (punchData?.data || [])
      const nextPunchMap: Record<
        string,
        { punchIn: string | null; punchOut: string | null; isPunchedIn: boolean }
      > = {}

      const toSortable = (raw: string | null | undefined) => {
        if (!raw || raw === '00:00:00') return null
        const p = raw.includes('T') || raw.includes('-') ? dayjs(raw) : dayjs(`${targetDate}T${raw}`)
        return p.isValid() ? p : null
      }

      punchList.forEach((p: any) => {
        const empId = typeof p?.employee === 'string' ? p.employee : p?.employee?._id
        if (!empId) return

        const cur = nextPunchMap[empId] || { punchIn: null, punchOut: null, isPunchedIn: false }

        const inParsed = toSortable(p?.punchIn)
        if (inParsed) {
          const prevIn = toSortable(cur.punchIn)
          if (!prevIn || inParsed.isBefore(prevIn)) {
            cur.punchIn = p.punchIn
          }
        }

        const outStr = typeof p?.punchOut === 'string' ? p.punchOut.trim() : p?.punchOut
        const outParsed = toSortable(outStr)
        if (outParsed) {
          const prevOut = toSortable(cur.punchOut)
          if (!prevOut || outParsed.isAfter(prevOut)) {
            cur.punchOut = outStr
          }
        } else if (p?.punchIn && (!outStr || outStr === '' || outStr === '00:00:00')) {
          cur.isPunchedIn = true
        }

        nextPunchMap[empId] = cur
      })

      setPunchMap(nextPunchMap)

      const nextBreakMap: Record<
        string,
        { totalBreaks: number; totalBreakMinutes: number; isOnBreak: boolean; activeBreakType?: string }
      > = {}

      if (breakCountRes && breakCountRes.ok) {
        const breakCountData = await breakCountRes.json()
        const rows = Array.isArray(breakCountData) ? breakCountData : (breakCountData?.data || [])
        rows.forEach((b: any) => {
          const empId = b?._id ? String(b._id) : ''
          if (!empId) return
          let mins = Number(b?.totalBreakMinutes || 0)
          if (!mins && typeof b?.totalBreakTime === 'string') {
            const hMatch = b.totalBreakTime.match(/(\d+)\s*h/i)
            const mMatch = b.totalBreakTime.match(/(\d+)\s*m/i)
            mins = (hMatch ? Number(hMatch[1]) * 60 : 0) + (mMatch ? Number(mMatch[1]) : 0)
          }
          nextBreakMap[empId] = {
            totalBreaks: Number(b?.totalBreaks || 0),
            totalBreakMinutes: mins,
            isOnBreak: false,
          }
        })
      }

      if (activeBreakRes && activeBreakRes.ok) {
        const activeData = await activeBreakRes.json()
        const activeRows = Array.isArray(activeData) ? activeData : (activeData?.data || [])
        activeRows.forEach((ab: any) => {
          const empId = typeof ab?.employee === 'string' ? ab.employee : ab?.employee?._id
          if (!empId) return
          const existing = nextBreakMap[empId] || { totalBreaks: 0, totalBreakMinutes: 0, isOnBreak: false }
          nextBreakMap[empId] = {
            ...existing,
            isOnBreak: true,
            activeBreakType: ab?.type || 'Break',
          }
        })
      }

      setBreakMap(nextBreakMap)
    } catch (error) {
      console.error('Failed to fetch punches/breaks:', error)
    }
  }

  useEffect(() => {
    fetchPunchesAndBreaksForDate(todayYmd)
  }, [])

  useEffect(() => {
    if (dialogOpen) {
      fetchPunchesAndBreaksForDate(selectedDate)
    }
  }, [dialogOpen, selectedDate])

  const handleDateChangeInDialog = async (newDate: string) => {
    if (!newDate) return
    setSelectedDate(newDate)
    if (!dialogQuery) return
    setDialogLoading(true)
    try {
      if (dialogQuery.kind === 'status' || dialogQuery.kind === 'notMarked') {
        const rows = await fetchAttendanceForDate(newDate, dialogQuery)
        setSelectedEmployees(rows)
      } else if (dialogQuery.kind === 'category') {
        // Re-filter category list using that date's attendance status
        if (newDate === todayYmd) {
          let filteredList = dialogQuery.list
          if (dialogQuery.filterType === 'present') {
            filteredList = filteredList.filter((e) => e.isPresent === true)
          } else if (dialogQuery.filterType === 'absent') {
            filteredList = filteredList.filter((e) => e.isPresent === false)
          }
          setSelectedEmployees(filteredList)
        } else {
          const dObj = dayjs(newDate)
          const headers = {
            Authorization: `Bearer ${token} ${company_id}`,
            'Content-Type': 'application/json',
          }
          const res = await fetch(
            `${process.env.NEXT_PUBLIC_APP_URL}/attendence/get?month=${dObj.month() + 1}&year=${dObj.year()}&page=1&limit=10000&keyword=&location=`,
            { method: 'GET', headers }
          )
          const json = await res.json()
          const allRows = Array.isArray(json?.attendances) ? json.attendances : Array.isArray(json) ? json : []
          const statusById = new Map<string, string>()
          allRows.forEach((r: any) => {
            if (!r?.date || dayjs(r.date).format('YYYY-MM-DD') !== newDate) return
            const id = String(typeof r?.employee === 'string' ? r.employee : r?.employee?._id || '')
            if (id) statusById.set(id, String(r?.status || '').toLowerCase())
          })
          const filtered = dialogQuery.list.filter((emp: any) => {
            const st = statusById.get(String(emp?._id || '')) || ''
            const isPres = st === 'present' || st.includes('wfh') || st.includes('field') || st.includes('half')
            if (dialogQuery.filterType === 'present') return isPres
            if (dialogQuery.filterType === 'absent') return !isPres
            return true
          })
          setSelectedEmployees(filtered)
        }
      }
    } catch (error) {
      console.error('Failed to load datewise attendance:', error)
    } finally {
      setDialogLoading(false)
    }
  }

  const downloadEmployeeList = async () => {
    try {
      const targetDate = selectedDate || todayYmd;
      const params = new URLSearchParams({ date: targetDate });

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_APP_URL}/punch/export-shift-summary?${params.toString()}`,
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token} ${company_id}`,
          },
        }
      );

      if (!response.ok) throw new Error('Export failed');

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${dialogTitle}_${targetDate}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Download failed:', error);
    }
  };

  // ─── Totals ────────────────────────────────────────────────────────────────

  let totalPresent = 0
  let totalAbsent = 0
  let totalLeave = 0
  let totalHalfDay = 0
  let totalWorkforce = 0

  for (const item of attendanceCountsByLocation) {
    totalPresent += Number(item?.Present || 0)
    totalAbsent += Number(item?.Absent || 0)
    totalLeave += Number(item?.On_Leave || 0)
    totalHalfDay += Number(item?.On_Half || 0)
    totalWorkforce += Number(item?.totalEmployeesToday || 0)
  }

  const totalAll =
    Number(employeeCounts.totalEmployees || 0) +
    Number(employeeCounts.totalInterns || 0) +
    Number(employeeCounts.totalChannelPartners || 0)

  const totalMarked = totalPresent + totalAbsent + totalLeave + totalHalfDay
  const totalNotMarked = Math.max(0, totalAll - totalMarked)

  // ─── Punch-time grouping helpers ────────────────────────────────────────────

  const parsePunchTime = (raw: string | null | undefined) => {
    if (!raw) return null
    const parsed = raw.includes('T') || raw.includes('-')
      ? dayjs(raw)
      : dayjs(`2000-01-01T${raw}`)
    return parsed.isValid() ? parsed : null
  }

  const getPunchGroup = (parsed: dayjs.Dayjs | null): PunchGroupKey => {
    if (!parsed) return 'none'
    const tenAM = parsed.clone().hour(10).minute(0).second(59)
    const tenFifteen = parsed.clone().hour(10).minute(15).second(59)
    const onePFifteen = parsed.clone().hour(13).minute(15).second(59)

    if (parsed.isBefore(tenAM)) return 'onTime'
    if (!parsed.isAfter(tenFifteen)) return 'grace'
    if (parsed.isAfter(onePFifteen)) return 'halfday'
    return 'late'
  }
  const buildGroupedEmployees = (list: any[]) => {
    const groups: Record<PunchGroupKey, any[]> = {
      onTime: [],
      grace: [],
      late: [],
      halfday: [],
      none: [],
    }

    list.forEach((item: any) => {
      const employee = item?.employee || item
      if (!employee || typeof employee !== 'object' || Array.isArray(employee)) return

      const empPunch = punchMap[employee?._id]
      const punchInRaw = item?.punchIn || empPunch?.punchIn
      const punchOutRaw = item?.punchOut && item.punchOut !== '00:00:00' ? item.punchOut : empPunch?.punchOut
      const parsed = parsePunchTime(punchInRaw)
      const parsedOut = parsePunchTime(punchOutRaw)
      const group = getPunchGroup(parsed)

      groups[group].push({
        item,
        employee,
        parsed,
        parsedOut,
        isPunchedIn: Boolean(empPunch?.isPunchedIn),
      })
    })

      ; (['onTime', 'grace', 'late', 'halfday', 'none'] as PunchGroupKey[]).forEach((key) => {
        groups[key].sort((a, b) => {
          const timeA = a.parsed ? a.parsed.format('HH:mm:ss') : '23:59:59'
          const timeB = b.parsed ? b.parsed.format('HH:mm:ss') : '23:59:59'
          return timeA.localeCompare(timeB)
        })
      })

    return groups
  }

  const renderEmployeeRow = (
    entry: {
      item: any
      employee: any
      parsed: dayjs.Dayjs | null
      parsedOut: dayjs.Dayjs | null
      isPunchedIn: boolean
    },
    index: number
  ) => {
    const { employee, parsed, parsedOut, isPunchedIn } = entry
    const name = `${employee?.first_name || ''} ${employee?.last_name || ''}`
    const initials = getInitials(employee?.first_name || '', employee?.last_name || '')
    const bgColor = getAvatarColor(employee?.first_name || '')
    const punchInTime = parsed ? parsed.format('hh:mm A') : null
    const punchOutTime = parsedOut ? parsedOut.format('hh:mm A') : null
    const breakInfo = breakMap[employee?._id]
    const isViewingToday = selectedDate === todayYmd
    const showActiveIn = isViewingToday && isPunchedIn
    const showOnBreak = isViewingToday && Boolean(breakInfo?.isOnBreak)

    const group = getPunchGroup(parsed)
    const badgeConfig = group === 'none' ? NONE_GROUP : PUNCH_GROUPS[group]

    return (
      <EmployeeRow key={employee?._id || index} sx={{ flexWrap: { xs: 'wrap', sm: 'nowrap' } }}>
        <Avatar bgcolor={bgColor}>
          {employee?.image ? (
            <img src={employee.image} alt={name} />
          ) : (
            initials
          )}
        </Avatar>

        <Box flex={1} minWidth={0}>
          <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
            <Typography
              fontSize="14px"
              fontWeight={600}
              color="#0f172a"
              lineHeight={1.3}
            >
              {name.trim() || "—"}
            </Typography>

            {employee?.location && (
              <Box
                sx={{
                  px: 1,
                  py: 0.2,
                  borderRadius: "20px",
                  bgcolor:
                    employee.location.toLowerCase().includes("noida")
                      ? "#e0f2fe"
                      : "#ecfdf5",
                  color:
                    employee.location.toLowerCase().includes("noida")
                      ? "#0369a1"
                      : "#15803d",
                  fontSize: "11px",
                  fontWeight: 700,
                  display: "flex",
                  alignItems: "center",
                  gap: 0.4,
                }}
              >
                📍
                {employee.location.toLowerCase().includes("noida")
                  ? "N"
                  : employee.location.toLowerCase().includes("bareilly")
                    ? "B"
                    : employee.location}
              </Box>
            )}
          </Box>

          <Typography
            variant="caption"
            color="text.secondary"
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 0.5,
              mt: 0.3,
            }}
          >
            💼 {employee?.designation || employee?.code || ""}
          </Typography>
        </Box>

        {(punchInTime || punchOutTime || breakInfo) && (
          <Box
            display="flex"
            alignItems="center"
            justifyContent="flex-end"
            gap={0.6}
            flexWrap="wrap"
            sx={{ flexShrink: 0, ml: { xs: '54px', sm: 0 } }}
          >
            {punchInTime && (
              <Box
                title="Punch In"
                sx={{
                  background: badgeConfig.bg,
                  border: `1px solid ${badgeConfig.border}`,
                  borderRadius: '8px',
                  px: 1,
                  py: 0.4,
                  whiteSpace: 'nowrap',
                }}
              >
                <Typography
                  variant="caption"
                  sx={{ color: badgeConfig.color, fontWeight: 600, fontSize: '11px' }}
                >
                  In: {punchInTime}
                </Typography>
              </Box>
            )}

            {punchInTime && (
              <Box
                title={
                  showActiveIn
                    ? punchOutTime
                      ? `Currently Punched In (Last Out: ${punchOutTime})`
                      : 'Currently Punched In'
                    : punchOutTime
                      ? 'Punch Out'
                      : 'No Punch Out'
                }
                sx={{
                  background: showActiveIn ? '#f0fdf4' : punchOutTime ? '#fef2f2' : '#f1f5f9',
                  border: `1px solid ${showActiveIn ? '#bbf7d0' : punchOutTime ? '#fecaca' : '#cbd5e1'}`,
                  borderRadius: '8px',
                  px: 1,
                  py: 0.4,
                  whiteSpace: 'nowrap',
                }}
              >
                <Typography
                  variant="caption"
                  sx={{
                    color: showActiveIn ? '#15803d' : punchOutTime ? '#dc2626' : '#475569',
                    fontWeight: 600,
                    fontSize: '11px',
                  }}
                >
                  Out: {showActiveIn ? 'Active' : punchOutTime || '--'}
                </Typography>
              </Box>
            )}

            {punchInTime && (
              <Box
                title={
                  showOnBreak
                    ? `Currently on ${breakInfo?.activeBreakType || 'Break'}`
                    : `Total Breaks: ${breakInfo?.totalBreaks || 0}`
                }
                sx={{
                  background: showOnBreak
                    ? '#fef3c7'
                    : breakInfo?.totalBreaks
                      ? '#fff7ed'
                      : '#f8fafc',
                  border: `1px solid ${
                    showOnBreak
                      ? '#f59e0b'
                      : breakInfo?.totalBreaks
                        ? '#fed7aa'
                        : '#e2e8f0'
                  }`,
                  borderRadius: '8px',
                  px: 1,
                  py: 0.4,
                  whiteSpace: 'nowrap',
                  animation: showOnBreak ? `${pulse} 1.5s infinite` : 'none',
                }}
              >
                <Typography
                  variant="caption"
                  sx={{
                    color: showOnBreak
                      ? '#b45309'
                      : breakInfo?.totalBreaks
                        ? '#c2410c'
                        : '#64748b',
                    fontWeight: 600,
                    fontSize: '11px',
                  }}
                >
                  {showOnBreak
                    ? `☕ On Break${breakInfo && breakInfo.totalBreakMinutes > 0 ? ` (${formatBreakDuration(breakInfo.totalBreakMinutes)})` : ''}`
                    : `☕ ${formatBreakDuration(breakInfo?.totalBreakMinutes || 0)}${breakInfo?.totalBreaks ? ` (${breakInfo.totalBreaks})` : ''}`}
                </Typography>
              </Box>
            )}
          </Box>
        )}
      </EmployeeRow>
    )
  }
  const groupedSelectedEmployees = buildGroupedEmployees(selectedEmployees)

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <DashboardWrapper>

      <HeaderCard elevation={0}>
        <Box display='flex' alignItems='flex-start' justifyContent='space-between' flexWrap='wrap' gap={2} mb={3}>
          <Box>
            <Typography
              variant='h5'
              fontWeight={700}
              color='#0f172a'
              letterSpacing='-0.4px'
              gutterBottom
            >
              Attendance Dashboard
            </Typography>
            <Typography variant='body2' color='text.secondary'>
              {dayjs().format('dddd, MMMM D, YYYY')}
            </Typography>
          </Box>

          <Box display='flex' alignItems='center' gap={1.5}>
            <TotalBadge>
              <IconCircle>
                <PeopleAltIcon sx={{ fontSize: 22, color: 'white' }} />
              </IconCircle>
              <Box>
                <Typography variant='caption' sx={{ color: 'rgba(255,255,255,0.65)', display: 'block' }}>
                  Total employees
                </Typography>
                <Typography variant='h6' fontWeight={700} color='white' lineHeight={1}>
                  {totalAll}
                </Typography>
              </Box>
            </TotalBadge>

            <ExpandButton
              expanded={accClicked}
              onClick={() => setAccClicked(!accClicked)}
              size='small'
              aria-label='Toggle location cards'
            >
              <ExpandMoreIcon sx={{ color: '#475569' }} />
            </ExpandButton>
          </Box>
        </Box>

        {/* Category cards */}
        <Grid container spacing={2} mb={3}>
          {/* EMPLOYEES CARD */}
          <Grid item xs={12} sm={4}>
            <CategoryChip elevation={0} chipcolor='#10b981'
              onClick={() => handleOpenList('All Employees', employeeCounts.employeeList, 'all')}
            >
              <IconCircle><WorkIcon sx={{ fontSize: 22, color: 'white' }} /></IconCircle>
              <Box flex={1}>
                <Typography variant='caption' sx={{ color: 'rgba(255,255,255,0.75)', display: 'block' }}>
                  Employees
                </Typography>
                <Typography variant='h6' fontWeight={700} color='white' lineHeight={1}>
                  {Number(employeeCounts.totalEmployees || 0)}
                </Typography>

                {/* Present / Absent clickable badges */}
                <Box display='flex' gap={1} mt={0.8} onClick={(e) => e.stopPropagation()}>
                  <Box
                    onClick={() => handleOpenList('Present Employees', employeeCounts.employeeList, 'present')}
                    sx={{
                      background: 'rgba(255,255,255,0.25)', borderRadius: '8px',
                      px: 1, py: 0.3, cursor: 'pointer',
                      '&:hover': { background: 'rgba(255,255,255,0.4)' }
                    }}
                  >
                    <Typography variant='caption' sx={{ color: 'white', fontWeight: 600, fontSize: '11px' }}>
                      ✅ {employeeCounts.presentEmployees} Present
                    </Typography>
                  </Box>
                  <Box
                    onClick={() => handleOpenList('Absent Employees', employeeCounts.employeeList, 'absent')}
                    sx={{
                      background: 'rgba(0,0,0,0.18)', borderRadius: '8px',
                      px: 1, py: 0.3, cursor: 'pointer',
                      '&:hover': { background: 'rgba(0,0,0,0.28)' }
                    }}
                  >
                    <Typography variant='caption' sx={{ color: 'white', fontWeight: 600, fontSize: '11px' }}>
                      ❌ {employeeCounts.absentEmployees} Absent
                    </Typography>
                  </Box>
                </Box>
              </Box>
            </CategoryChip>
          </Grid>

          {/* INTERNS CARD */}
          <Grid item xs={12} sm={4}>
            <CategoryChip elevation={0} chipcolor='#f59e0b'
              onClick={() => handleOpenList('All Interns', employeeCounts.internList, 'all')}
            >
              <IconCircle><SchoolIcon sx={{ fontSize: 22, color: 'white' }} /></IconCircle>
              <Box flex={1}>
                <Typography variant='caption' sx={{ color: 'rgba(255,255,255,0.75)', display: 'block' }}>
                  Interns
                </Typography>
                <Typography variant='h6' fontWeight={700} color='white' lineHeight={1}>
                  {Number(employeeCounts.totalInterns || 0)}
                </Typography>
                <Box display='flex' gap={1} mt={0.8} onClick={(e) => e.stopPropagation()}>
                  <Box
                    onClick={() => handleOpenList('Present Interns', employeeCounts.internList, 'present')}
                    sx={{
                      background: 'rgba(255,255,255,0.25)', borderRadius: '8px',
                      px: 1, py: 0.3, cursor: 'pointer',
                      '&:hover': { background: 'rgba(255,255,255,0.4)' }
                    }}
                  >
                    <Typography variant='caption' sx={{ color: 'white', fontWeight: 600, fontSize: '11px' }}>
                      ✅ {employeeCounts.presentInterns} Present
                    </Typography>
                  </Box>
                  <Box
                    onClick={() => handleOpenList('Absent Interns', employeeCounts.internList, 'absent')}
                    sx={{
                      background: 'rgba(0,0,0,0.18)', borderRadius: '8px',
                      px: 1, py: 0.3, cursor: 'pointer',
                      '&:hover': { background: 'rgba(0,0,0,0.28)' }
                    }}
                  >
                    <Typography variant='caption' sx={{ color: 'white', fontWeight: 600, fontSize: '11px' }}>
                      ❌ {employeeCounts.absentInterns} Absent
                    </Typography>
                  </Box>
                </Box>
              </Box>
            </CategoryChip>
          </Grid>

          {/* CHANNEL PARTNERS CARD */}
          <Grid item xs={12} sm={4}>
            <CategoryChip elevation={0} chipcolor='#6366f1'
              onClick={() => handleOpenList('All Channel Partners', employeeCounts.channelPartnerList, 'all')}
            >
              <IconCircle><HandshakeIcon sx={{ fontSize: 22, color: 'white' }} /></IconCircle>
              <Box flex={1}>
                <Typography variant='caption' sx={{ color: 'rgba(255,255,255,0.75)', display: 'block' }}>
                  Channel partners
                </Typography>
                <Typography variant='h6' fontWeight={700} color='white' lineHeight={1}>
                  {Number(employeeCounts.totalChannelPartners || 0)}
                </Typography>
                <Box display='flex' gap={1} mt={0.8} onClick={(e) => e.stopPropagation()}>
                  <Box
                    onClick={() => handleOpenList('Present Channel Partners', employeeCounts.channelPartnerList, 'present')}
                    sx={{
                      background: 'rgba(255,255,255,0.25)', borderRadius: '8px',
                      px: 1, py: 0.3, cursor: 'pointer',
                      '&:hover': { background: 'rgba(255,255,255,0.4)' }
                    }}
                  >
                    <Typography variant='caption' sx={{ color: 'white', fontWeight: 600, fontSize: '11px' }}>
                      ✅ {employeeCounts.presentChannelPartners} Present
                    </Typography>
                  </Box>
                  <Box
                    onClick={() => handleOpenList('Absent Channel Partners', employeeCounts.channelPartnerList, 'absent')}
                    sx={{
                      background: 'rgba(0,0,0,0.18)', borderRadius: '8px',
                      px: 1, py: 0.3, cursor: 'pointer',
                      '&:hover': { background: 'rgba(0,0,0,0.28)' }
                    }}
                  >
                    <Typography variant='caption' sx={{ color: 'white', fontWeight: 600, fontSize: '11px' }}>
                      ❌ {employeeCounts.absentChannelPartners} Absent
                    </Typography>
                  </Box>
                </Box>
              </Box>
            </CategoryChip>
          </Grid>
        </Grid>

        {/* Attendance status cards */}
        <Grid container spacing={2}>
          {[
            { label: 'Present', value: `${totalPresent}/${totalAll}`, color: '#22c55e', status: 'Present', title: 'Present Employees', delay: 0 },
            { label: 'Absent', value: `${totalAbsent}/${totalAll}`, color: '#ef4444', status: 'Absent', title: 'Absent Employees', delay: 60 },
            { label: 'On leave', value: `${totalLeave}/${totalAll}`, color: '#f59e0b', status: 'On Leave', title: 'On Leave Employees', delay: 120 },
            { label: 'Half day', value: `${totalHalfDay}/${totalAll}`, color: '#3b82f6', status: 'On Half', title: 'Half Day Employees', delay: 180 },
            { label: 'Not marked', value: `${totalNotMarked}/${totalAll}`, color: '#94a3b8', status: 'Not Marked', title: 'Not Marked Employees', delay: 240 },
          ].map((s) => (
            <Grid item xs={6} sm={2.4} key={s.label}>
              <StatusCard
                elevation={0}
                cardcolor={s.color}
                delay={s.delay}
                onClick={() => s.status === 'Not Marked' ? handleNotMarkedClick() : handleStatusClickGlobal(s.status, s.title)}
              >
                <Typography variant='caption' sx={{ color: 'rgba(255,255,255,0.78)', fontWeight: 500, letterSpacing: '0.3px', textTransform: 'uppercase', fontSize: '11px' }}>
                  {s.label}
                </Typography>
                <StatusNumber>{s.value}</StatusNumber>
                <Typography variant='caption' sx={{ color: 'rgba(255,255,255,0.6)', fontSize: '11px', mt: 0.5, display: 'block' }}>
                  Tap to view list
                </Typography>
              </StatusCard>
            </Grid>
          ))}
        </Grid>

      </HeaderCard>

      {/* ── Location Cards ── */}
      <Collapse in={accClicked}>
        {loading ? (
          <Box display='flex' justifyContent='center' py={4}>
            <Loader />
          </Box>
        ) : (
          <>
            <Box display='flex' alignItems='center' gap={1} mb={1.5} px={0.5}>
              <LocationOnIcon sx={{ fontSize: 18, color: '#6366f1' }} />
              <Typography variant='body2' fontWeight={600} color='#475569'>
                By location
              </Typography>
            </Box>
            <Grid container spacing={1.5}>
              {attendanceCountsByLocation.map((item) => (
                <LocationCard
                  key={item._id}
                  location={item._id}
                  data={item}
                  handleStatusClick={handleStatusClick}
                />
              ))}
            </Grid>
          </>
        )}
      </Collapse>

      {/* ── Employee List Dialog ── */}
      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        maxWidth={false}
        fullWidth
        PaperProps={{
          sx: {
            maxWidth: '680px',
            borderRadius: '20px',
            border: '1px solid #e8eaf0',
            boxShadow: '0 16px 48px rgba(0,0,0,0.12)',
          },
        }}
      >
        <DialogTitle
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            pb: 1,
            pt: 1.5,
            px: 3,
            fontWeight: 700,
            fontSize: '1rem',
            color: '#0f172a',
          }}
        >
          {dialogTitle}
          <IconButton
            size='small'
            onClick={() => setDialogOpen(false)}
            sx={{ background: '#f1f3f9', borderRadius: '8px', '&:hover': { background: '#e2e6f3' } }}
          >
            <CloseIcon fontSize='small' />
          </IconButton>
        </DialogTitle>

        <DialogContent sx={{ px: 3, pb: 3, pt: '16px !important' }}>
          <Box
            display="flex"
            alignItems="center"
            justifyContent="space-between"
            flexWrap="wrap"
            gap={1.5}
            mt={0.5}
            mb={1.5}
          >
            <TextField
              type="date"
              size="small"
              label="Select Date"
              value={selectedDate}
              onChange={(e) => handleDateChangeInDialog(e.target.value)}
              InputLabelProps={{ shrink: true }}
              inputProps={{ max: todayYmd }}
              sx={{
                minWidth: 170,
                '& .MuiOutlinedInput-root': { borderRadius: '10px' },
              }}
            />
            {selectedEmployees.length > 0 && dialogTitle.toLowerCase().includes('present') && (
              <Button
                size="small"
                variant="contained"
                startIcon={<DownloadIcon />}
                onClick={downloadEmployeeList}
                sx={{
                  borderRadius: "10px",
                  textTransform: "none",
                }}
              >
                Download ({dayjs(selectedDate).format('DD MMM')})
              </Button>
            )}
          </Box>

          {dialogLoading && (
            <Box display='flex' justifyContent='center' alignItems='center' py={4} gap={2}>
              <CircularProgress size={20} sx={{ color: '#6366f1' }} />
              <Typography variant='body2' color='text.secondary'>Loading...</Typography>
            </Box>
          )}

          {!dialogLoading && selectedEmployees.length === 0 && (
            <Box textAlign='center' py={4}>
              <PeopleAltIcon sx={{ fontSize: 40, color: '#e2e8f0', mb: 1 }} />
              <Typography color='text.secondary' variant='body2'>
                No employees found for {dayjs(selectedDate).format('DD MMM YYYY')}.
              </Typography>
            </Box>
          )}
          {!dialogLoading && selectedEmployees.length > 0 && (
            <>
              {(['onTime', 'grace', 'late', 'halfday', 'none'] as PunchGroupKey[]).map((key) => {
                const groupList = groupedSelectedEmployees[key]
                if (!groupList || groupList.length === 0) return null

                const config = key === 'none' ? NONE_GROUP : PUNCH_GROUPS[key]

                return (
                  <Box key={key}>
                    <GroupHeader groupcolor={config.color} groupbg={config.bg} groupborder={config.border}>
                      <Box display='flex' alignItems='center'>
                        <span className='dot' />
                        <Typography variant='caption' fontWeight={700} sx={{ color: config.color, letterSpacing: '0.2px' }}>
                          {config.label} ({groupList.length} employees)
                        </Typography>
                      </Box>
                      {/* <Typography variant='caption' fontWeight={700} sx={{ color: config.color }}>
                        {groupList.length} Employees
                      </Typography> */}
                    </GroupHeader>
                    {groupList.map((entry, index) => renderEmployeeRow(entry, index))}
                  </Box>
                )
              })}
            </>
          )}

        </DialogContent>
      </Dialog>

    </DashboardWrapper>
  )
}

export default EmployeeAttendanceStatus
