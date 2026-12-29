'use client'

import { useState, useEffect, useCallback } from 'react'

import { useRouter } from 'next/navigation'

import { useSelector, useDispatch } from 'react-redux'
import { Avatar, Box, Grid, Typography, TextField, Button, Dialog, DialogTitle, DialogContent, DialogActions, Autocomplete, alpha } from '@mui/material'
import FormControl from '@mui/material/FormControl'
import AddIcon from '@mui/icons-material/Add'
import EventBusyIcon from '@mui/icons-material/EventBusy'
import ModuleAccessButton from '@/components/access-control/ModuleAccessButton'

import { toast, ToastContainer } from 'react-toastify'

import { fetchEmployees, resetEmployees } from '../redux/features/employees/employeesSlice'
import { fetchDesignations } from '@/redux/features/designation/designationSlice'
import Loader from '../components/loader/loader'
import EmployeeForm from '@/components/employee/EmployeeForm'
import EmployeeCard from '@/components/employee/EmployeeCard'
import { utility } from '@/utility'
import { deleteEmployee } from '@/redux/features/employees/employeesSlice'
import 'react-toastify/dist/ReactToastify.css'
import type { RootState } from '@/redux/store'
import useDebounce from '@/utility/debounce/useDebounce'
import * as XLSX from 'xlsx'
import { saveAs } from 'file-saver'

const { isTokenExpired } = utility()

export default function EmployeeGrid() {
  const dispatch = useDispatch()
  const { employees, hasMore, loading, error } = useSelector((state: RootState) => state.employees)
  const { designations } = useSelector((state: RootState) => state.designations)
  const [showForm, setShowForm] = useState(false)
  const [userRole, setUserRole] = useState('')
  const [selectedEmployee, setSelectedEmployee] = useState(null)
  const [searchName, setSearchName] = useState('')
  const [selectedDesignation, setSelectedDesignation] = useState('')
  const [page, setPage] = useState(1)
  const [attendanceStatus, setAttendanceStatus] = useState({})
  const [showOnBreakOnly, setShowOnBreakOnly] = useState(false)
  const [showOnFieldOnly, setShowOnFieldOnly] = useState(false)

  const [allEmployeesForFilter, setAllEmployeesForFilter] = useState<any[]>([])
  const [filterLoading, setFilterLoading] = useState(false)
  const [currentUserId, setCurrentUserId] = useState('')
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null)
  const [deleteLeavingDate, setDeleteLeavingDate] = useState<string>('')
  const [deleting, setDeleting] = useState(false)

  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
  const router = useRouter()
  const allowedRoles = [1, 6]
  const allowedOnBreakEmployeeIds = ['6a54bdac51196b767850dc37']

  const canViewOnBreak =
    allowedRoles.includes(Number(userRole)) || allowedOnBreakEmployeeIds.includes(String(currentUserId))

  const capitalizeWords = (name: string) => {
    if (!name) return ''

    return name
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ')
  }

  useEffect(() => {
    if (isTokenExpired(token)) {
      localStorage.removeItem('token')
      router.push('/login')
    } else {
      if (userRole === '') {
        const user = JSON.parse(localStorage.getItem('user') || '{}')

        setUserRole(user.role)
        setCurrentUserId(String(user.id || user._id || ''))
      }
    }
  }, [token, userRole, router])

  useEffect(() => {
    dispatch(fetchDesignations({ page: 1, limit: 100, keyword: '' }))
  }, [dispatch])

  useEffect(() => {
    if (searchName === '' && selectedDesignation === '') {
      dispatch(fetchEmployees({ page, limit: 12, search: '', designation: '' }))
    }
  }, [dispatch, page, searchName, selectedDesignation])

  const handleScroll = useCallback(() => {
    if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 500 && !loading && hasMore) {
      setPage(prevPage => {
        const nextPage = prevPage + 1

        dispatch(fetchEmployees({ page: nextPage, limit: 12, search: searchName, designation: selectedDesignation }))

        return nextPage
      })
    }
  }, [loading, hasMore, searchName, selectedDesignation, dispatch])

  useEffect(() => {
    window.addEventListener('scroll', handleScroll)

    return () => window.removeEventListener('scroll', handleScroll)
  }, [handleScroll])

  const handleAddEmployeeClick = () => {
    setSelectedEmployee(null)
    setShowForm(true)
  }

  const handleEditEmployeeClick = id => {
    setSelectedEmployee(id)
    setShowForm(true)
  }

  const handleClose = () => {
    setShowForm(false)
  }

  const handleDelete = (id: string) => {
    setDeleteTargetId(id)
    setDeleteLeavingDate('')
  }

  const handleCloseDeleteDialog = () => {
    if (deleting) return
    setDeleteTargetId(null)
  }

  const confirmDeleteEmployee = async () => {
    if (!deleteTargetId) return

    const targetEmp =
      employees.find((emp: any) => emp._id === deleteTargetId) ||
      allEmployeesForFilter.find((emp: any) => emp._id === deleteTargetId)

    if (deleteLeavingDate && targetEmp?.joining_date) {
      const doj = new Date(targetEmp.joining_date)
      const dol = new Date(deleteLeavingDate)
      doj.setHours(0, 0, 0, 0)
      dol.setHours(0, 0, 0, 0)
      if (!Number.isNaN(doj.getTime()) && !Number.isNaN(dol.getTime()) && dol < doj) {
        toast.error('Date of leaving cannot be earlier than joining date.')
        return
      }
    }

    setDeleting(true)
    try {
      if (deleteLeavingDate) {
        const companyId = JSON.parse(localStorage.getItem('user') || '{}')?.company_id || ''
        const formData = new FormData()
        formData.append('leaving_date', deleteLeavingDate)

        const updateRes = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/employees/update/${deleteTargetId}`, {
          method: 'PUT',
          headers: token ? { Authorization: `Bearer ${token} ${companyId}` } : undefined,
          body: formData
        })

        if (!updateRes.ok) {
          const updateErr = await updateRes.json().catch(() => ({}))
          toast.error(updateErr?.error || updateErr?.message || 'Failed to save leaving date.')
          setDeleting(false)
          return
        }
      }

      const response = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/employees/delete/${deleteTargetId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        }
      })

      if (response.ok) {
        dispatch(deleteEmployee(deleteTargetId))
        toast.success('Employee moved to Ex-Employees successfully.')
        setDeleteTargetId(null)
      } else {
        const errorResult = await response.json()

        toast.error(`Failed to delete employee: ${errorResult.message}`)
      }
    } catch (error) {
      console.error('Error:', error)
      toast.error('Error deleting employee. Please try again.')
    } finally {
      setDeleting(false)
    }
  }

  // Extracted so it can be reused (initial load + re-run when filters toggle)
  const fetchAttendanceStatus = async () => {
    try {

      const today = new Date().toISOString().split('T')[0]

      const companyId =
        JSON.parse(localStorage.getItem('user') || '{}')?.company_id

      const authHeader = `Bearer ${token} ${companyId}`

      // PRESENT EMPLOYEES
      const punchRes = await fetch(
        `${process.env.NEXT_PUBLIC_APP_URL}/punch/punches/date/${today}`,
        {
          headers: {
            Authorization: authHeader
          }
        }
      )


      const punchData = await punchRes.json()


      // LEAVE EMPLOYEES
      const leaveRes = await fetch(
        `${process.env.NEXT_PUBLIC_APP_URL}/attendence/today-leaves?company_id=${companyId}`,
        {
          headers: {
            Authorization: authHeader
          }
        }
      )

      const leaveData = await leaveRes.json()

      const halfRes = await fetch(
        `${process.env.NEXT_PUBLIC_APP_URL}/attendence/on-half/${today}`,
        {
          headers: {
            Authorization: authHeader
          }
        }
      )

      const halfData = await halfRes.json()

      const statusMap = {}

      // PRESENT EMPLOYEES
      punchData?.forEach((item: any) => {

        const empId = (item.employee?._id || item.employee?.id || item.employee)?.toString()?.trim()

        if (!empId) return
        if (item.type === 'FIELD') {
          statusMap[empId] = 'FIELD'
          return
        }

        // PUNCH OUT DONE
        if (item.punchOut && item.punchOut !== '') {

          statusMap[empId] = 'COMPLETED'

        } else {

          // STILL ACTIVE
          statusMap[empId] = 'PRESENT'
        }
      })
      leaveData?.employees?.forEach((item: any) => {

        const empId = item.employee?._id

        if (empId) {
          statusMap[empId.toString()] = 'LEAVE'
        }
      })

      // HALF DAY
      halfData?.forEach((item: any) => {

        const empId =
          (
            item.employee_id ||
            item.employeeId ||
            item._id
          )?.toString()?.trim()

        if (!empId) return

        // If already punched in / active
        if (
          statusMap[empId] === 'PRESENT' ||
          statusMap[empId] === 'COMPLETED'
        ) {

          return
        }

        // Otherwise show half day
        statusMap[empId] = 'HALF_DAY'
      })
      const breakRes = await fetch(
        `${process.env.NEXT_PUBLIC_APP_URL}/breaksheet/active-breaks?companyId=${companyId}&date=${today}`,
        {
          headers: {
            Authorization: authHeader
          }
        }
      )

      const breakData = await breakRes.json()

      const breakList = Array.isArray(breakData)
        ? breakData
        : breakData?.breaks || breakData?.data || []

      // BREAK
      breakList?.forEach((item: any) => {

        const empId = (item.employee?._id || item.employee?.id || item.employee)?.toString()?.trim()

        if (empId) {
          const type = (item.type || item.breakType || '').toLowerCase()

          if (type === 'on_field' || type.includes('field')) {
            statusMap[empId] = 'FIELD'
          } else {
            statusMap[empId] = 'BREAK'
          }
        }
      })

      setAttendanceStatus(statusMap)

    } catch (error) {
      console.error('Attendance Status Error:', error)
    }
  }

  useEffect(() => {
    if (token) {
      fetchAttendanceStatus()
    }
  }, [token])


  const fetchAllEmployeesForStatusFilter = async () => {
    try {
      setFilterLoading(true)

      const companyId =
        JSON.parse(localStorage.getItem('user') || '{}')?.company_id

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_APP_URL}/employees/get?page=1&limit=10000&search=&designation=`,
        {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token} ${companyId}`
          }
        }
      )

      if (!response.ok) {
        throw new Error('Failed to fetch full employee list')
      }

      const data = await response.json()

      // Match whatever shape employeesSlice already expects.
      // Common shapes: { employees: [...] }, { data: [...] }, or just [...]
      const list = Array.isArray(data)
        ? data
        : data.employees || data.data || []

      setAllEmployeesForFilter(list)
    } catch (error) {
      console.error('Fetch all employees (filter) error:', error)
      toast.error('Could not load full employee list for filtering.')
    } finally {
      setFilterLoading(false)
    }
  }

  // Whenever either status filter is turned on, refresh both the
  // attendance status map and the full employee list, so the filter
  // is always working off fresh, complete data.
  useEffect(() => {
    if ((showOnBreakOnly || showOnFieldOnly) && token) {
      fetchAttendanceStatus()
      fetchAllEmployeesForStatusFilter()
    }
  }, [showOnBreakOnly, showOnFieldOnly, token])

  const debouncedSearchName = useDebounce(searchName, 500)
  const debouncedDesignation = useDebounce(selectedDesignation, 500)

  useEffect(() => {
    if (debouncedSearchName !== '' || debouncedDesignation !== '') {
      dispatch(resetEmployees())
      dispatch(
        fetchEmployees({
          page: 1,
          limit: 12,
          search: debouncedSearchName,
          designation: debouncedDesignation
        })
      )
    }
  }, [debouncedSearchName, debouncedDesignation, dispatch])

  const handleInputChange = e => {
    const searchValue = e.target.value

    setSelectedDesignation('')
    setSearchName(searchValue)

    if (searchValue === '') {
      setPage(1)
      dispatch(resetEmployees())
    }
  }

  const handleDesignationChange = newValue => {
    setSearchName('')
    setSelectedDesignation(newValue || '')

    if (!newValue) {
      setPage(1)
      dispatch(resetEmployees())
    }
  }
  const downloadAllEmployeesExcel = async () => {
    try {

      const allEmployeeData = await Promise.all(
        employees.map(async (employee: any) => {

          let profileData = {}

          try {
            const response = await fetch(
              `${process.env.NEXT_PUBLIC_APP_URL}/profile/${employee._id}`
            )

            if (response.ok) {
              profileData = await response.json()
            }
          } catch (err) {
            console.log('Profile fetch error', err)
          }

          return {
            EmployeeCode: employee.code || '',

            FullName:
              `${employee.first_name || ''} ${employee.last_name || ''}`,

            Email: employee.email || '',

            Contact: employee.contact || profileData?.personalDetails?.phoneNumber || '',

            Designation: employee.designation || '',

            Location: employee.location || '',

            DOB: (employee.dob || profileData?.personalDetails?.dateOfBirth)
              ? new Date(employee.dob || profileData?.personalDetails?.dateOfBirth).toLocaleDateString()
              : '',

            JoiningDate: (employee.joining_date || profileData?.joining_date)
              ? new Date(employee.joining_date || profileData?.joining_date)
                .toLocaleDateString()
              : '',

            AttendanceStatus:
              attendanceStatus[
              employee._id?.toString()?.trim()
              ] || 'N/A',

            FatherName:
              profileData?.personalDetails?.fatherName || '',

            MotherName:
              profileData?.personalDetails?.motherName || '',

            MaritalStatus:
              profileData?.personalDetails?.maritalStatus || '',

            BloodGroup:
              profileData?.personalDetails?.bloodGroup || '',

            PanNumber:
              profileData?.personalDetails?.panCardNumber ||
              profileData?.bankDetails?.panCardNumber ||
              '',

            AadhaarNumber:
              profileData?.personalDetails?.aadhaarCardNumber ||
              profileData?.addressDetails?.aadhaarCardNumber ||
              '',

            EmergencyContact:
              profileData?.personalDetails?.emergencyContact || '',

            EmergencyRelation:
              profileData?.personalDetails?.emergencyRelation || '',

            EmergencyRelationName:
              profileData?.personalDetails?.emergencyRelationName || '',

            BankName:
              profileData?.bankDetails?.bankName || '',

            AccountNumber:
              profileData?.bankDetails?.accountNumber || '',

            IFSC:
              profileData?.bankDetails?.ifscCode || '',

            PermanentAddress:
              profileData?.addressDetails
                ?.permanentAddress || '',

            CurrentAddress:
              profileData?.addressDetails
                ?.currentAddress || '',

            Skills:
              profileData?.skills?.join(', ') || ''
          }
        })
      )

      const worksheet =
        XLSX.utils.json_to_sheet(allEmployeeData)

      const workbook = XLSX.utils.book_new()

      XLSX.utils.book_append_sheet(
        workbook,
        worksheet,
        'Employees Full Data'
      )

      const excelBuffer = XLSX.write(workbook, {
        bookType: 'xlsx',
        type: 'array'
      })

      const fileData = new Blob([excelBuffer], {
        type:
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8'
      })

      saveAs(fileData, 'Employees_Full_Data.xlsx')

    } catch (error) {
      console.error('Excel Download Error:', error)
    }
  }

  const filterSourceList = (showOnBreakOnly || showOnFieldOnly)
    ? allEmployeesForFilter
    : employees

  const displayedEmployees = showOnBreakOnly
    ? filterSourceList.filter(
      (employee: any) =>
        attendanceStatus[employee._id?.toString()?.trim()] === 'BREAK'
    )
    : showOnFieldOnly
      ? filterSourceList.filter(
        (employee: any) =>
          attendanceStatus[employee._id?.toString()?.trim()] === 'FIELD'
      )
      : filterSourceList

  return (
    <>
      <ToastContainer position='top-center' autoClose={3000} />
      <Box sx={{ flexGrow: 1, padding: 2 }}>
        <Dialog open={showForm} onClose={handleClose} fullWidth maxWidth='md'>
          <DialogContent>
            <EmployeeForm
              employee={selectedEmployee}
              handleClose={handleClose}
              employees={employees}
              fetchEmployees={fetchEmployees}
              page={page}
            />
          </DialogContent>
        </Dialog>

        <Dialog
          open={Boolean(deleteTargetId)}
          onClose={handleCloseDeleteDialog}
          fullWidth
          maxWidth='xs'
          PaperProps={{ sx: { borderRadius: 3, overflow: 'hidden' } }}
        >
          {(() => {
            const targetEmp =
              employees.find((emp: any) => emp._id === deleteTargetId) ||
              allEmployeesForFilter.find((emp: any) => emp._id === deleteTargetId)
            const targetName = targetEmp
              ? `${capitalizeWords(targetEmp.first_name)} ${capitalizeWords(targetEmp.last_name)}`.trim()
              : ''
            const targetDesignation = targetEmp?.designation_id?.title || targetEmp?.designation || ''
            const minDate = targetEmp?.joining_date ? String(targetEmp.joining_date).slice(0, 10) : undefined
            const isDateBeforeJoining = Boolean(
              deleteLeavingDate &&
                minDate &&
                /^\d{4}-\d{2}-\d{2}$/.test(minDate) &&
                deleteLeavingDate < minDate
            )

            return (
              <>
                <DialogTitle sx={{ pb: 1, display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Box
                    sx={{
                      width: 40,
                      height: 40,
                      borderRadius: 2,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      bgcolor: theme => alpha(theme.palette.error.main, 0.12),
                      color: 'error.main',
                      flexShrink: 0
                    }}
                  >
                    <EventBusyIcon fontSize='small' />
                  </Box>
                  <Box>
                    <Typography variant='h6' fontWeight={700} sx={{ lineHeight: 1.2 }}>
                      Move to Ex-Employees
                    </Typography>
                    <Typography variant='caption' color='text.secondary'>
                      Set the Date of Leaving before archiving
                    </Typography>
                  </Box>
                </DialogTitle>
                <DialogContent sx={{ pt: 1.5 }}>
                  {targetEmp && (
                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1.5,
                        p: 1.5,
                        mb: 2,
                        borderRadius: 2,
                        border: '1px solid',
                        borderColor: 'divider',
                        bgcolor: theme => alpha(theme.palette.text.primary, 0.03)
                      }}
                    >
                      <Avatar src={targetEmp.image} alt={targetName} sx={{ width: 42, height: 42 }} />
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant='subtitle2' fontWeight={700} noWrap>
                          {targetName || 'Selected Employee'}
                        </Typography>
                        <Typography variant='caption' color='text.secondary' noWrap display='block'>
                          {targetDesignation || 'Employee'}
                          {minDate ? ` • DOJ: ${minDate}` : ''}
                        </Typography>
                      </Box>
                    </Box>
                  )}
                  <Typography variant='body2' color='text.secondary' sx={{ mb: 2 }}>
                    This employee will be removed from the active list and archived under Ex-Employees.
                  </Typography>
                  <TextField
                    fullWidth
                    size='small'
                    label='Date of Leaving (Optional)'
                    type='date'
                    value={deleteLeavingDate}
                    onChange={e => setDeleteLeavingDate(e.target.value)}
                    error={isDateBeforeJoining}
                    helperText={
                      isDateBeforeJoining
                        ? 'Date of leaving cannot be earlier than joining date.'
                        : minDate
                          ? `Leave blank to auto-use last punch date (must be on or after ${minDate})`
                          : 'Leave blank to auto-use last punch date.'
                    }
                    inputProps={minDate ? { min: minDate } : undefined}
                    InputLabelProps={{ shrink: true }}
                  />
                </DialogContent>
                <DialogActions sx={{ px: 3, py: 2, borderTop: '1px solid', borderColor: 'divider', gap: 1 }}>
                  <Button
                    onClick={handleCloseDeleteDialog}
                    disabled={deleting}
                    color='inherit'
                    sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={confirmDeleteEmployee}
                    disabled={deleting || isDateBeforeJoining}
                    variant='contained'
                    color='error'
                    sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600, px: 2.5 }}
                  >
                    {deleting ? 'Moving...' : 'Move to Ex-Employees'}
                  </Button>
                </DialogActions>
              </>
            )
          })()}
        </Dialog>

        <Box display='flex' justifyContent='space-between' alignItems='center' mb={2}>
          <Box>
            <Typography sx={{ fontSize: '2em' }} variant='h5' gutterBottom>
              Employee
            </Typography>
            <Typography sx={{ fontSize: '1em', fontWeight: 'bold' }} variant='subtitle1' gutterBottom>
              Dashboard / Employee
            </Typography>
          </Box>
          <Box display='flex' alignItems='center' gap={2}>
            {canViewOnBreak && (

              <Button
                variant='contained'
                onClick={() => {
                  setShowOnBreakOnly(prev => !prev)
                  if (!showOnBreakOnly) setShowOnFieldOnly(false)
                }}
                sx={{
                  backgroundColor: showOnBreakOnly ? '#1976d2' : '#e3f2fd',
                  borderRadius: '3rem',
                  fontWeight: 'bold',
                  color: showOnBreakOnly ? '#fff' : '#1976d2',
                  border: '1px solid #1976d2',
                  '&:hover': { backgroundColor: '#90caf9' }
                }}
              >
                {showOnBreakOnly ? 'Show All' : '☕On Break'}
              </Button>
            )}
            {allowedRoles.includes(Number(userRole)) && (
              <Button
                variant="contained"
                onClick={() => {
                  setShowOnFieldOnly(prev => !prev)
                  if (!showOnFieldOnly) setShowOnBreakOnly(false)
                }}
                sx={{
                  backgroundColor: showOnFieldOnly ? '#2e7d32' : '#e8f5e9',
                  borderRadius: '3rem',
                  fontWeight: 'bold',
                  color: showOnFieldOnly ? '#fff' : '#2e7d32',
                  border: '1px solid #2e7d32',
                  '&:hover': {
                    backgroundColor: '#81c784'
                  }
                }}
              >
                {showOnFieldOnly ? 'Show All' : '📍 On Field'}
              </Button>
            )}
            {allowedRoles.includes(Number(userRole)) && (
              <Button
                sx={{
                  borderRadius: 50,
                  backgroundColor: '#ff902f',
                  '&:hover': { backgroundColor: '#e67e22' },
                }}
                variant="contained"
                startIcon={<AddIcon />}
                onClick={handleAddEmployeeClick}
              >
                Add Employee
              </Button>
            )}
            {allowedRoles.includes(Number(userRole)) && (

              <Button
                variant='contained'
                color='success'
                onClick={downloadAllEmployeesExcel}
                sx={{
                  borderRadius: '3rem',
                  fontWeight: 'bold'
                }}
              >
                Employee details
              </Button>
            )}
            {allowedRoles.includes(Number(userRole)) && (
              <Button
                variant='contained'
                onClick={() => router.push('/deleted-emp')}
                sx={{
                  backgroundColor: '#ffebee',
                  borderRadius: '3rem',
                  fontWeight: 'bold',
                  color: '#d32f2f',
                  border: '1px solid #d32f2f',
                  '&:hover': { backgroundColor: '#f8d7da' }
                }}
              >
                Ex Employees
              </Button>
            )}
            <ModuleAccessButton
              title='Employees'
              label='Access'
              permissionKeys={[
                'employees.view',
                'employees.create',
                'employees.edit',
                'employees.delete',
                'employees.restore',
                'employees.export'
              ]}
            />
          </Box>
        </Box>

        <Grid container spacing={4} alignItems='center' mb={4}>
          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              label='Employee Name'
              variant='outlined'
              value={searchName}
              onChange={handleInputChange}
            />
          </Grid>
          <Grid item xs={12} md={6}>
            <FormControl fullWidth>
              <Autocomplete
                id='designation-select'
                // Use a Set to ensure unique values from both new and old fields
                options={Array.from(new Set(designations.map(d => d.title || d.designation)))}
                getOptionLabel={option => option || ''}
                renderInput={params => <TextField {...params} label='Select Designation' variant='outlined' />}
                value={selectedDesignation}
                onChange={(event, newValue) => handleDesignationChange(newValue)}
              />
            </FormControl>
          </Grid>
        </Grid>
        <Grid container spacing={4}>
          {error ? (
            <Typography sx={{ p: 4 }}>Error: {error}</Typography>
          ) : (

            displayedEmployees.map((employee: any) => (
              <Grid item xs={12} sm={6} md={3} key={employee._id}>
                <EmployeeCard
                  employee={employee}
                  id={employee._id}
                  status={
                    attendanceStatus[
                    employee._id?.toString()?.trim()]
                  }
                  handleEditEmployeeClick={handleEditEmployeeClick}
                  capitalizeWords={capitalizeWords}
                  handleDelete={handleDelete}
                />
              </Grid>
            ))
          )}
        </Grid>
        {(loading || filterLoading) && <Loader />}
      </Box>
    </>
  )
}
