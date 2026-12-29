'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { debounce } from 'lodash';
import { DataGrid, GridColDef, GridToolbar } from '@mui/x-data-grid';
import {
  Button,
  Typography,
  Box,
  Grid,
  InputAdornment,
  TextField,
  Dialog,
  DialogContent,
  Chip,
  createTheme,
  ThemeProvider,
  DialogActions,
  DialogTitle,
  Tabs,
  Tab,
  Alert,
  Snackbar,
  useMediaQuery,
  useTheme,
  Paper,
  Container,
  CircularProgress,
  MenuItem,
} from '@mui/material';
import SearchIcon from "@mui/icons-material/Search";
import AddIcon from '@mui/icons-material/Add';
import ModuleAccessButton from '@/components/access-control/ModuleAccessButton';
import { hasExplicitAllow, hasExplicitDeny } from '@/utility/permissions';
import DeleteIcon from '@mui/icons-material/Delete';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import { DriveFileRenameOutlineOutlined } from '@mui/icons-material';
import * as XLSX from 'xlsx';
import { useDispatch, useSelector } from 'react-redux';
import { ToastContainer, toast } from 'react-toastify';
import { format } from 'date-fns';
import type { AppDispatch, RootState } from '@/redux/store';
import { fetchHolidays, fetchPastHolidays } from '@/redux/features/holidays/holidaysSlice';
import 'react-toastify/dist/ReactToastify.css';
import AddHolidayForm from '@/components/holiday/HolidayForm';
import { useSettings } from '@/@core/hooks/useSettings';
import HolidayPolicyInfo from '@/components/holiday/HolidayPolicyInfo';

export default function HolidayGrid() {
  const dispatch: AppDispatch = useDispatch();
  const {
    holidays, total, filteredHoliday,
    pastHolidays, pastTotal, filteredPastHoliday,
    loading, error
  } = useSelector((state: RootState) => state.holidays);

  // Theme and responsive breakpoints
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isTablet = useMediaQuery(theme.breakpoints.between('sm', 'md'));

  // Tab state: "upcoming", "past", or "employees"
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past' | 'employees'>('upcoming');

  // All Employees Holiday List state
  const [empHolYear, setEmpHolYear] = useState<number>(2026);
  const [empHolLoading, setEmpHolLoading] = useState(false);
  const [empHolList, setEmpHolList] = useState<any[]>([]);
  const [empHolRows, setEmpHolRows] = useState<any[]>([]);
  const [empHolMatrixRows, setEmpHolMatrixRows] = useState<any[]>([]);
  const [empHolViewMode, setEmpHolViewMode] = useState<'summary' | 'details'>('summary');
  const [empHolLetter, setEmpHolLetter] = useState<string>('ALL');
  const [empHolFilterHoliday, setEmpHolFilterHoliday] = useState<string>('ALL');
  const [empHolFilterStatus, setEmpHolFilterStatus] = useState<string>('APPLIED_ONLY');
  const [empHolKeyword, setEmpHolKeyword] = useState<string>('');
  const yearDataCacheRef = useRef<Record<number, any>>({});

  // Shared states for dialog, user info, etc.
  const [showForm, setShowForm] = useState(false);
  const [selectedHoliday, setSelectedHoliday] = useState(null);
  const [userRole, setUserRole] = useState<string>("");
  const [userId, setUserId] = useState<string>("");
  const [openDialog, setOpenDialog] = useState(false);
  const [holidayToDelete, setHolidayToDelete] = useState<string | null>(null);
  const [openAlert, setOpenAlert] = useState(false);
  const [alertMessage, setAlertMessage] = useState('');
  const [alertSeverity, setAlertSeverity] = useState<'error' | 'success'>('success');
  const [exporting, setExporting] = useState(false);
  const { settings } = useSettings();

  // Pagination and search states for upcoming holidays
  const [upPage, setUpPage] = useState(1);
  const [upLimit, setUpLimit] = useState(10);
  const [upKeyword, setUpKeyword] = useState('');

  // Pagination and search states for past holidays
  const [pastPage, setPastPage] = useState(1);
  const [pastLimit, setPastLimit] = useState(10);
  const [pastKeyword, setPastKeyword] = useState('');

  // Debounced fetch for upcoming holidays
  const debouncedFetchUpcoming = useCallback(
    debounce(() => {
      dispatch(fetchHolidays({ page: upPage, limit: upLimit, keyword: upKeyword }));
    }, 300),
    [upPage, upLimit, upKeyword]
  );

  // Debounced fetch for past holidays
  const debouncedFetchPast = useCallback(
    debounce(() => {
      dispatch(fetchPastHolidays({ page: pastPage, limit: pastLimit, keyword: pastKeyword }));
    }, 300),
    [pastPage, pastLimit, pastKeyword]
  );

  // Fetch data when active tab or related states change
  useEffect(() => {
    if (activeTab === 'upcoming') {
      debouncedFetchUpcoming();
    } else if (activeTab === 'past') {
      debouncedFetchPast();
    }
    return () => {
      debouncedFetchUpcoming.cancel();
      debouncedFetchPast.cancel();
    };
  }, [activeTab, upPage, upLimit, upKeyword, pastPage, pastLimit, pastKeyword, debouncedFetchUpcoming, debouncedFetchPast]);

  // Handle tab change
  const handleTabChange = (event: React.SyntheticEvent, newValue: 'upcoming' | 'past' | 'employees') => {
    setActiveTab(newValue);
  };

  // Input change handlers for search fields
  const handleUpSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUpKeyword(e.target.value);
  };

  const handlePastSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPastKeyword(e.target.value);
  };

  // Pagination handlers for upcoming and past separately
  const handleUpPaginationChange = (params: { page: number; pageSize: number }) => {
    setUpPage(params.page + 1);
    setUpLimit(params.pageSize);
    debouncedFetchUpcoming();
  };

  const handlePastPaginationChange = (params: { page: number; pageSize: number }) => {
    setPastPage(params.page + 1);
    setPastLimit(params.pageSize);
    debouncedFetchPast();
  };

  // Load user role from localStorage
  useEffect(() => {
    const user = JSON.parse(localStorage.getItem("user") || '{}');
    setUserRole(user.role);
    setUserId(user.id);
  }, []);

  // Other handlers for add, edit, delete remain unchanged
  const handleHolidayAddClick = () => {
    setSelectedHoliday(null);
    setShowForm(true);
  };

  const handleHolidayEditClick = (id: string) => {
    setSelectedHoliday(id);
    setShowForm(true);
  };

  const handleHolidayDeleteClick = (id: string) => {
    setHolidayToDelete(id);
    setOpenDialog(true);
  };

  const handleConfirmDelete = async () => {
    if (holidayToDelete) {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/holidays/delete/${holidayToDelete}`, { method: 'DELETE' });
        const data = await response.json();

        if (response.ok) {
          setAlertMessage('Holiday deleted successfully');
          setAlertSeverity('success');
          // Re-fetch data based on the active tab
          activeTab === 'upcoming' ? debouncedFetchUpcoming() : debouncedFetchPast();
        } else {
          setAlertMessage(data.message || 'Failed to delete holiday');
          setAlertSeverity('error');
        }
        setOpenAlert(true);
      } catch (error) {
        setAlertMessage('An error occurred while deleting the holiday');
        setAlertSeverity('error');
        setOpenAlert(true);
      }
      setOpenDialog(false);
    }
  };

  const handleCancelDelete = () => {
    setOpenDialog(false);
    setHolidayToDelete(null);
  };

  const handleCloseForm = () => {
    setShowForm(false);
  };

  // Shared helper: fetch all holidays, employees, and leave status for a year (cached per year)
  const fetchYearHolidayEmployeeData = async (
    exportYear: number,
    forceRefresh = false
  ): Promise<{
    allHolidays: any[];
    empList: any[];
    detailRows: any[];
    empAppliedCounts: Map<string, number>;
    matrixRows: any[];
  }> => {
    if (!forceRefresh && yearDataCacheRef.current[exportYear]) {
      return yearDataCacheRef.current[exportYear];
    }
    const toLocalYMD = (val: any): string => {
      if (!val) return '';
      const s = String(val).trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
      const d = new Date(s);
      if (!isNaN(d.getTime())) return format(d, 'yyyy-MM-dd');
      return s.split('T')[0];
    };

    const token = localStorage.getItem('token') || '';
    const userObj = JSON.parse(localStorage.getItem('user') || '{}');
    const companyId = userObj.company_id || '';
    const authHeader = `Bearer ${token} ${companyId}`;
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || '';

    const [resUpcoming, resPast, resEmp, resLeaves] = await Promise.all([
      fetch(`${baseUrl}/holidays/get?page=1&limit=500&keyword=`, {
        headers: { Authorization: authHeader },
      }),
      fetch(`${baseUrl}/holidays/getPast?page=1&limit=500&keyword=`, {
        headers: { Authorization: authHeader },
      }),
      fetch(`${baseUrl}/employees/get?page=1&limit=10000`, {
        headers: { Authorization: authHeader },
      }),
      fetch(`${baseUrl}/leaves/get?page=1&limit=10000&month=0&year=${exportYear}&keyword=`, {
        headers: { Authorization: authHeader },
      }),
    ]);

    const dataUpcoming = resUpcoming.ok ? await resUpcoming.json() : {};
    const dataPast = resPast.ok ? await resPast.json() : {};
    const empData = resEmp.ok ? await resEmp.json() : {};
    const leavesData = resLeaves.ok ? await resLeaves.json() : {};

    const listUpcoming = Array.isArray(dataUpcoming?.holidays)
      ? dataUpcoming.holidays
      : Array.isArray(dataUpcoming)
        ? dataUpcoming
        : [];
    const listPast = Array.isArray(dataPast?.holidays)
      ? dataPast.holidays
      : Array.isArray(dataPast)
        ? dataPast
        : [];

    const seen = new Set<string>();
    const allHolidays: any[] = [];
    for (const h of [...listUpcoming, ...listPast]) {
      const cleanTitle = String(h.title || '').trim();
      const dateKey = toLocalYMD(h.start_date || h.date);
      const key = `${cleanTitle}|${dateKey}`;
      if (!seen.has(key) && dateKey.startsWith(String(exportYear))) {
        seen.add(key);
        allHolidays.push({ ...h, title: cleanTitle, dateKey });
      }
    }
    allHolidays.sort((a, b) => a.dateKey.localeCompare(b.dateKey));

    const empList: any[] = Array.isArray(empData)
      ? empData
      : empData.employees || empData.data || [];

    // Sort employees alphabetically (A -> Z)
    empList.sort((a, b) => {
      const na = (a.first_name ? `${a.first_name} ${a.last_name || ''}` : a.name || '').trim().toLowerCase();
      const nb = (b.first_name ? `${b.first_name} ${b.last_name || ''}` : b.name || '').trim().toLowerCase();
      return na.localeCompare(nb);
    });

    const rawLeaves: any[] = Array.isArray(leavesData)
      ? leavesData
      : leavesData.leaves ?? leavesData.data ?? [];

    const flatLeaves: { employeeId: string; startDate: string; endDate: string; status: string; leaveType: string; dayVal: number }[] = [];
    for (const item of rawLeaves) {
      if (!item) continue;
      if (Array.isArray(item.leaves)) {
        const emp = item.employee && typeof item.employee === 'object' ? item.employee : item._id;
        const empId = emp?._id ? String(emp._id) : '';
        for (const lv of item.leaves) {
          if (!lv) continue;
          const sDate = String(lv.start_date || lv.startDate || lv.date || '').split('T')[0];
          const dNum = Number(lv.day);
          flatLeaves.push({
            employeeId: String(lv.employee_id || empId),
            startDate: sDate,
            endDate: String(lv.end_date || lv.endDate || sDate).split('T')[0],
            status: lv.status || 'Applied',
            leaveType: lv.type || lv.leaveType || lv.leave_type || 'Leave',
            dayVal: dNum === 0.5 ? 0.5 : 1,
          });
        }
      } else {
        const emp = item.employee && typeof item.employee === 'object' ? item.employee : undefined;
        const empId = String(item.employee_id || (emp?._id ? emp._id : item.employee) || '');
        const sDate = String(item.start_date || item.startDate || item.date || '').split('T')[0];
        const dNum = Number(item.day);
        flatLeaves.push({
          employeeId: empId,
          startDate: sDate,
          endDate: String(item.end_date || item.endDate || sDate).split('T')[0],
          status: item.status || 'Applied',
          leaveType: item.type || item.leaveType || item.leave_type || 'Leave',
          dayVal: dNum === 0.5 ? 0.5 : 1,
        });
      }
    }

    const detailRows: any[] = [];
    const empAppliedCounts = new Map<string, number>();
    const matrixMap = new Map<string, Record<string, number | string>>();

    // Fetch ALL Attendance records for the months that have holidays using /attendence/get
    const holidayMonths = Array.from(
      new Set(allHolidays.map((h) => Number(String(h.dateKey).split('-')[1])).filter((m) => m >= 1 && m <= 12))
    );
    const holidayDateSet = new Set(allHolidays.map((h) => h.dateKey));
    holidayDateSet.add(`${exportYear}-01-25`); // Also capture Jan 25 for 25/26 Jan Republic Day option
    const attendanceByDate = new Map<string, Map<string, any>>();

    await Promise.all(
      holidayMonths.map(async (m) => {
        try {
          const attRes = await fetch(
            `${baseUrl}/attendence/get?month=${m}&year=${exportYear}&page=1&limit=10000&keyword=&location=`,
            { headers: { Authorization: authHeader, 'Content-Type': 'application/json' } }
          );
          if (!attRes.ok) return;
          const attJson = await attRes.json();
          const attList = Array.isArray(attJson?.attendances)
            ? attJson.attendances
            : Array.isArray(attJson)
              ? attJson
              : [];
          for (const item of attList) {
            const dStr = toLocalYMD(item?.date);
            if (!holidayDateSet.has(dStr)) continue;
            if (!attendanceByDate.has(dStr)) attendanceByDate.set(dStr, new Map());
            const byEmp = attendanceByDate.get(dStr)!;
            const eId = String(item?.employee?._id || item?.employee_id || (typeof item?.employee === 'string' ? item.employee : '') || '');
            if (eId) byEmp.set(eId, item);
          }
        } catch {
          // ignore month error
        }
      })
    );

    const todayStr = new Date().toISOString().split('T')[0];

    for (const emp of empList) {
      const eid = String(emp._id || emp.id || '');
      const name = emp.first_name
        ? `${emp.first_name} ${emp.last_name || ''}`.trim()
        : emp.name || 'Employee';
      const doj = emp.joining_date ? String(emp.joining_date).split('T')[0] : '';
      matrixMap.set(eid, {
        Name: name,
        'Emp Code': emp.employee_code || emp.code || '',
        DOJ: doj,
        Location: emp.location || '',
        Department: emp.department || '',
      });
    }

    for (const h of allHolidays) {
      const holDate = h.dateKey;
      const holCol = h.title || holDate;
      const attMap = attendanceByDate.get(holDate);
      const applicants = new Map<string, { status: string; leaveType: string; dayVal: number }>();
      for (const lv of flatLeaves) {
        if (holDate >= lv.startDate && holDate <= lv.endDate) {
          applicants.set(lv.employeeId, { status: lv.status, leaveType: lv.leaveType, dayVal: lv.dayVal });
        }
      }
      const dayName = holDate
        ? new Date(`${holDate}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'long' })
        : '';

      for (const emp of empList) {
        const eid = String(emp._id || emp.id || '');
        const eCode = String(emp.employee_code || emp.code || '');
        const name = emp.first_name
          ? `${emp.first_name} ${emp.last_name || ''}`.trim()
          : emp.name || 'Employee';
        const match = applicants.get(eid);
        const status = match?.status || 'Not Applied';
        const leaveType = match?.leaveType || '—';
        const doj = emp.joining_date ? toLocalYMD(emp.joining_date) : '';

        // Real attendance record on this holiday date (match strictly by employee _id)
        const att = attMap?.get(eid);
        let attStatus = att?.status || (holDate <= todayStr ? 'Not Punched (Holiday)' : 'Upcoming');
        const punchIn = att?.punchIn || att?.punch_in || '-';
        const punchOut = att?.punchOut || att?.punch_out || '-';

        const isWorkedAtt = (a: any) => {
          if (!a) return false;
          const s = String(a.status || '').toLowerCase();
          return s.includes('present') || s.includes('wfh') || s.includes('field');
        };
        const isHalfAtt = (a: any) => {
          if (!a) return false;
          return String(a.status || '').toLowerCase().includes('half');
        };

        // Determine holiday taken value (1, 0.5, 0, or NA)
        // Present / Present (Not Completed) / On Wfh / On Field => 0 (worked on holiday)
        // On Half => 0.5
        // Absent / On Leave / Holiday / Not Punched on a passed holiday => 1
        // Special Rule for 26 Jan: 25 & 26 Jan option — if worked on EITHER 25 or 26 (or both) => 0
        let takenVal: number | 'NA' = 0;
        if (doj && holDate && doj > holDate) {
          takenVal = 'NA';
        } else if (holDate > todayStr) {
          takenVal = match && status.toLowerCase() !== 'rejected' ? match.dayVal : 0;
        } else if (holDate === `${exportYear}-01-26`) {
          const att25Map = attendanceByDate.get(`${exportYear}-01-25`);
          const att25 = att25Map?.get(eid);
          const w26 = isWorkedAtt(att);
          const w25 = isWorkedAtt(att25);
          const h26 = isHalfAtt(att);
          const h25 = isHalfAtt(att25);
          if (w26 && w25) {
            takenVal = 0;
          } else if ((w26 && h25) || (h26 && w25)) {
            takenVal = 0.5;
          } else {
            takenVal = 1;
          }
          attStatus = `25 Jan: ${att25?.status || 'Absent/Off'} | 26 Jan: ${att?.status || 'Absent/Off'}`;
        } else if (att) {
          if (isWorkedAtt(att)) {
            takenVal = 0;
          } else if (isHalfAtt(att)) {
            takenVal = 0.5;
          } else {
            takenVal = 1;
          }
        } else {
          // No punch-in record on a passed holiday (e.g. Holi / 15 Aug Mark) => 1
          takenVal = match && status.toLowerCase() !== 'rejected' ? match.dayVal : 1;
        }

        if (typeof takenVal === 'number' && takenVal > 0) {
          empAppliedCounts.set(eid, (empAppliedCounts.get(eid) || 0) + takenVal);
        }

        const mRow = matrixMap.get(eid);
        if (mRow) {
          mRow[holCol] = takenVal;
        }

        detailRows.push({
          id: `${holDate}-${h.title}-${eid}`,
          holidayName: h.title || '',
          holidayDate: holDate,
          holidayDay: dayName,
          employeeId: eid,
          employeeName: name,
          employeeCode: eCode,
          designation: emp.designation || '',
          department: emp.department || '',
          attendanceStatus: attStatus,
          attendanceUnit: takenVal,
          punchIn,
          punchOut,
          leaveType,
          leaveStatus: status,
        });
      }
    }

    const matrixRows = empList.map((emp) => {
      const eid = String(emp._id || emp.id || '');
      const row = matrixMap.get(eid) || {};
      const totalTaken = empAppliedCounts.get(eid) || 0;
      const allowed = 6;
      const diff = allowed - totalTaken;
      return {
        id: eid || String(row['Emp Code'] || row['Name'] || Math.random()),
        ...row,
        'Total Holiday Taken': totalTaken,
        'Allowed Holiday': allowed,
        'Balance / Excess': diff < 0 ? `Excess: ${Math.abs(diff)}` : `Balance: ${diff}`,
      };
    });

    const result = { allHolidays, empList, detailRows, empAppliedCounts, matrixRows };
    yearDataCacheRef.current[exportYear] = result;
    return result;
  };

  // Load rows for the "All Employees Holidays" tab
  const loadEmployeeHolidayRows = useCallback(async (yearToLoad: number, forceRefresh = false) => {
    if (!forceRefresh && yearDataCacheRef.current[yearToLoad]) {
      const cached = yearDataCacheRef.current[yearToLoad];
      setEmpHolList(cached.allHolidays);
      setEmpHolRows(cached.detailRows);
      setEmpHolMatrixRows(cached.matrixRows);
      return;
    }
    setEmpHolLoading(true);
    try {
      const { allHolidays, detailRows, matrixRows } = await fetchYearHolidayEmployeeData(yearToLoad, forceRefresh);
      setEmpHolList(allHolidays);
      setEmpHolRows(detailRows);
      setEmpHolMatrixRows(matrixRows);
    } catch (err: any) {
      setAlertMessage(err?.message || 'Failed to load employee holiday list');
      setAlertSeverity('error');
      setOpenAlert(true);
    } finally {
      setEmpHolLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'employees' && userRole === '1') {
      loadEmployeeHolidayRows(empHolYear);
    }
  }, [activeTab, empHolYear, userRole, loadEmployeeHolidayRows]);

  // Export all holidays + employee leave status to Excel
  const handleExportExcel = async (exportYear = 2026) => {
    setExporting(true);
    try {
      const { allHolidays, empList, detailRows, empAppliedCounts, matrixRows } = await fetchYearHolidayEmployeeData(exportYear);

      if (allHolidays.length === 0) {
        setAlertMessage(`${exportYear} ke liye koi holiday nahi mili.`);
        setAlertSeverity('error');
        setOpenAlert(true);
        return;
      }

      const todayStr = new Date().toISOString().split('T')[0];

      // Sheet 1: Holidays List
      const holidayRows = allHolidays.map((h, i) => ({
        'Sr. No.': i + 1,
        'Holiday Name': h.title || '',
        Date: h.dateKey,
        Day: h.dateKey
          ? new Date(`${h.dateKey}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'long' })
          : '',
        Status: h.dateKey >= todayStr ? 'Upcoming' : 'Passed',
        Note: h.note || h.description || '',
      }));

      // Sheet 2: ONLY Employees who took Holiday/Leave on Holiday Dates (from Attendance or Applied)
      const holidayLeavesOnlyRows = detailRows
        .filter((r) => (typeof r.attendanceUnit === 'number' && r.attendanceUnit > 0) || r.leaveStatus !== 'Not Applied')
        .map((r, i) => ({
          'Sr. No.': i + 1,
          'Holiday Name': r.holidayName,
          'Holiday Date': r.holidayDate,
          'Holiday Day': r.holidayDay,
          'Employee Name': r.employeeName,
          'Employee Code': r.employeeCode,
          Department: r.department,
          Designation: r.designation,
          'Attendance Status': r.attendanceStatus,
          'Holiday Unit': r.attendanceUnit,
          'Punch In': r.punchIn,
          'Punch Out': r.punchOut,
          'Leave Type': r.leaveType,
          'Leave Status': r.leaveStatus,
        }));

      // Sheet 3: All Employees x All Holidays (including Not Applied)
      const excelDetailRows = detailRows.map((r) => ({
        'Holiday Name': r.holidayName,
        'Holiday Date': r.holidayDate,
        'Holiday Day': r.holidayDay,
        'Employee Name': r.employeeName,
        'Employee Code': r.employeeCode,
        Designation: r.designation,
        Department: r.department,
        'Attendance Status': r.attendanceStatus,
        'Holiday Unit': r.attendanceUnit,
        'Punch In': r.punchIn,
        'Punch Out': r.punchOut,
        'Leave Type': r.leaveType,
        'Leave Status': r.leaveStatus,
      }));

      // Sheet 4: Employee Summary
      const summaryRows = empList.map((emp, i) => {
        const eid = String(emp._id || emp.id || '');
        const name = emp.first_name
          ? `${emp.first_name} ${emp.last_name || ''}`.trim()
          : emp.name || 'Employee';
        const applied = empAppliedCounts.get(eid) || 0;
        return {
          'Sr. No.': i + 1,
          'Employee Name': name,
          'Employee Code': emp.employee_code || emp.code || '',
          Designation: emp.designation || '',
          Department: emp.department || '',
          'Total Holidays': allHolidays.length,
          Applied: applied,
          'Not Applied': Math.max(0, allHolidays.length - applied),
        };
      });

      const wb = XLSX.utils.book_new();

      const cleanMatrixRows = matrixRows.map((r: any) => {
        const ordered: Record<string, any> = {
          'Name (A-Z)': r.Name,
          'Total Holiday Taken': r['Total Holiday Taken'],
          'Allowed Holiday': r['Allowed Holiday'],
          'Balance / Excess': r['Balance / Excess'],
          DOJ: r.DOJ,
          'Emp Code': r['Emp Code'],
          Location: r.Location,
          Department: r.Department,
        };
        for (const h of allHolidays) {
          const col = h.title || h.dateKey;
          ordered[col] = r[col];
        }
        return ordered;
      });
      const wsMatrix = XLSX.utils.json_to_sheet(cleanMatrixRows);
      wsMatrix['!cols'] = [
        { wch: 24 }, { wch: 18 }, { wch: 15 }, { wch: 16 },
        { wch: 12 }, { wch: 14 }, { wch: 14 }, { wch: 18 },
        ...allHolidays.map(() => ({ wch: 15 })),
      ];
      XLSX.utils.book_append_sheet(wb, wsMatrix, `Holiday Matrix ${exportYear}`);

      const wsLeavesOnly = XLSX.utils.json_to_sheet(holidayLeavesOnlyRows);
      wsLeavesOnly['!cols'] = [
        { wch: 8 }, { wch: 28 }, { wch: 14 }, { wch: 14 }, { wch: 26 },
        { wch: 14 }, { wch: 20 }, { wch: 22 }, { wch: 14 }, { wch: 14 },
      ];
      XLSX.utils.book_append_sheet(wb, wsLeavesOnly, 'Leaves on Holiday Dates');

      const ws1 = XLSX.utils.json_to_sheet(holidayRows);
      ws1['!cols'] = [{ wch: 8 }, { wch: 30 }, { wch: 14 }, { wch: 14 }, { wch: 12 }, { wch: 32 }];
      XLSX.utils.book_append_sheet(wb, ws1, `Holidays ${exportYear}`);

      const ws2 = XLSX.utils.json_to_sheet(excelDetailRows);
      ws2['!cols'] = [
        { wch: 28 }, { wch: 14 }, { wch: 14 }, { wch: 26 },
        { wch: 14 }, { wch: 22 }, { wch: 20 }, { wch: 14 }, { wch: 14 },
      ];
      XLSX.utils.book_append_sheet(wb, ws2, 'All Employees Status');

      const ws3 = XLSX.utils.json_to_sheet(summaryRows);
      ws3['!cols'] = [
        { wch: 8 }, { wch: 26 }, { wch: 14 }, { wch: 22 },
        { wch: 20 }, { wch: 14 }, { wch: 10 }, { wch: 12 },
      ];
      XLSX.utils.book_append_sheet(wb, ws3, 'Employee Summary');

      XLSX.writeFile(wb, `F2Fintech_Holidays_${exportYear}.xlsx`);
      setAlertMessage(`F2Fintech_Holidays_${exportYear}.xlsx downloaded!`);
      setAlertSeverity('success');
      setOpenAlert(true);
    } catch (err: any) {
      setAlertMessage(err?.message || 'Excel export failed');
      setAlertSeverity('error');
      setOpenAlert(true);
    } finally {
      setExporting(false);
    }
  };

  // Responsive columns configuration
  const getColumns = (): GridColDef[] => {
    const baseColumns: GridColDef[] = [
      {
        field: 'day',
        headerName: 'Day',
        headerClassName: 'super-app-theme--header',
        headerAlign: 'center',
        align: 'center',
        flex: isMobile ? 0.7 : 0.5,
        minWidth: 80,
      },
      {
        field: 'title',
        headerName: 'Title',
        headerClassName: 'super-app-theme--header',
        headerAlign: 'center',
        align: 'center',
        flex: isMobile ? 1.2 : 1,
        minWidth: 120,
      },
    ];

    // Add date columns if not on mobile or based on screen size
    if (true) {
      baseColumns.push(
        {
          field: 'start_date',
          headerName: 'From',
          headerClassName: 'super-app-theme--header',
          headerAlign: 'center',
          align: 'center',
          flex: 1,
          minWidth: 110,
          renderCell: (params) => {
            const dateValue = params.value ? new Date(params.value) : null;
            return dateValue && !isNaN(dateValue.getTime())
              ? format(dateValue, isMobile ? 'dd-MMM' : 'dd-MMM-yyyy').toUpperCase()
              : 'Invalid Date';
          },
        },
        {
          field: 'end_date',
          headerName: 'To',
          headerClassName: 'super-app-theme--header',
          headerAlign: 'center',
          align: 'center',
          flex: 1,
          minWidth: 110,
          renderCell: (params) => {
            const dateValue = params.value ? new Date(params.value) : null;
            return dateValue && !isNaN(dateValue.getTime())
              ? format(dateValue, isMobile ? 'dd-MMM' : 'dd-MMM-yyyy').toUpperCase()
              : 'Invalid Date';
          },
        }
      );
    }

    // Add note column if space allows
    if (true) {
      baseColumns.push({
        field: 'note',
        headerName: 'Note',
        headerClassName: 'super-app-theme--header',
        headerAlign: 'center',
        align: 'center',
        flex: isMobile ? 1 : 1.5,
        minWidth: 100,
      });
    }

    // Add action column if user has permission
    if (!hasExplicitDeny('holidays.manage') && (hasExplicitAllow('holidays.manage') || userRole === '1')) {
      baseColumns.push({
        field: 'edit',
        headerName: 'Action',
        sortable: false,
        headerAlign: 'center',
        flex: isMobile ? 0.8 : 1,
        minWidth: 120,
        headerClassName: 'super-app-theme--header',
        renderCell: ({ row: { _id } }) => (
          <Box width={isMobile ? "100%" : "85%"} m="0 auto" p={isMobile ? "2px" : "5px"} display="flex" justifyContent="space-around">
            <Button
              color="info"
              variant="contained"
              onClick={() => handleHolidayEditClick(_id)}
              sx={{
                minWidth: isMobile ? '40px' : '50px',
                padding: isMobile ? '4px 8px' : '6px 16px',
                transition: 'all 0.3s ease',
                '&:hover': { transform: 'scale(1.05)' },
              }}
            >
              <DriveFileRenameOutlineOutlined fontSize={isMobile ? "small" : "medium"} />
            </Button>
            {!hasExplicitDeny('holidays.delete') && (
              <Button
                color="error"
                variant="contained"
                onClick={() => handleHolidayDeleteClick(_id)}
                sx={{
                  minWidth: isMobile ? '40px' : '50px',
                  padding: isMobile ? '4px 8px' : '6px 16px',
                  marginLeft: 1,
                  transition: 'all 0.3s ease',
                  '&:hover': { transform: 'scale(1.05)' },
                }}
              >
                <DeleteIcon fontSize={isMobile ? "small" : "medium"} />
              </Button>
            )}
          </Box>
        ),
      });
    }

    return baseColumns;
  };

  // Get responsive theme based on settings and device
  const responsiveTheme = createTheme({
    palette: {
      mode: settings.mode === 'dark' ? 'dark' : 'light',
      primary: { main: '#2c3ce3' },
      background: { default: settings.mode === 'dark' ? '#121212' : '#f4f6f9' },
    },
    typography: {
      fontFamily: 'Roboto, Arial, sans-serif',
      h4: {
        fontSize: isMobile ? '1.4rem' : '2rem',
      },
      subtitle1: {
        fontSize: isMobile ? '0.85rem' : '1rem',
      },
      button: {
        fontSize: isMobile ? '0.8rem' : '1rem',
      }
    },
    components: {
      MuiButton: {
        styleOverrides: {
          root: {
            textTransform: 'none',
            borderRadius: '12px',
            boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
            transition: 'all 0.3s ease',
            '&:hover': { transform: 'translateY(-2px)', boxShadow: '0 6px 8px rgba(0,0,0,0.15)' },
          },
        },
      },
      MuiTextField: {
        styleOverrides: {
          root: {
            '& .MuiOutlinedInput-root': {
              borderRadius: '12px',
              backgroundColor: settings.mode === 'dark' ? '#333' : 'white',
              boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
            },
          },
        },
      },
      MuiDataGrid: {
        styleOverrides: {
          root: {
            fontSize: isMobile ? '0.75rem' : '0.875rem',
          },
          columnHeaders: {
            fontSize: isMobile ? '0.8rem' : '1rem',
          },
        },
      },
      MuiTab: {
        styleOverrides: {
          root: {
            fontSize: isMobile ? '0.8rem' : '0.9rem',
            minWidth: isMobile ? 'auto' : '90px',
            padding: isMobile ? '6px 8px' : '12px 16px',
          },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: {
            width: isMobile ? '90%' : '80%',
            maxWidth: isMobile ? '100%' : '1200px',
            margin: isMobile ? '10px' : 'auto',
          },
        },
      },
    },
  });

  // Custom empty overlay for DataGrid
  const NoRowsOverlay = () => (
    <Box sx={{ p: 4, textAlign: 'center' }}>
      <Typography variant="subtitle1" sx={{ color: settings.mode === 'dark' ? '#ddd' : '#555' }}>
        No holidays found
      </Typography>
    </Box>
  );

  const filteredEmpHolRows = empHolRows.filter((r) => {
    if (empHolFilterHoliday !== 'ALL' && r.holidayName !== empHolFilterHoliday) return false;
    if (empHolFilterStatus === 'APPLIED_ONLY') {
      const hasAttLeave = typeof r.attendanceUnit === 'number' && r.attendanceUnit > 0;
      const hasApplied = (r.leaveStatus || '').toLowerCase() !== 'not applied';
      if (!hasAttLeave && !hasApplied) return false;
    } else if (empHolFilterStatus !== 'ALL') {
      const st = (r.leaveStatus || '').toLowerCase();
      if (empHolFilterStatus === 'Not Applied' && st !== 'not applied') return false;
      if (empHolFilterStatus !== 'Not Applied' && !st.includes(empHolFilterStatus.toLowerCase())) return false;
    }
    if (empHolKeyword.trim()) {
      const q = empHolKeyword.toLowerCase();
      return (
        (r.employeeName || '').toLowerCase().includes(q) ||
        (r.employeeCode || '').toLowerCase().includes(q) ||
        (r.department || '').toLowerCase().includes(q) ||
        (r.designation || '').toLowerCase().includes(q) ||
        (r.holidayName || '').toLowerCase().includes(q) ||
        (r.attendanceStatus || '').toLowerCase().includes(q) ||
        (r.leaveType || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredMatrixRows = empHolMatrixRows.filter((r) => {
    const nm = String(r.Name || '').trim();
    if (empHolLetter !== 'ALL' && !nm.toUpperCase().startsWith(empHolLetter)) return false;
    if (empHolKeyword.trim()) {
      const q = empHolKeyword.toLowerCase();
      return (
        nm.toLowerCase().includes(q) ||
        String(r['Emp Code'] || '').toLowerCase().includes(q) ||
        String(r.Department || '').toLowerCase().includes(q) ||
        String(r.Location || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const getMatrixSummaryColumns = (): GridColDef[] => [
    { field: 'Name', headerName: 'Employee Name (A-Z)', minWidth: 180, flex: 1.2, headerClassName: 'super-app-theme--header' },
    {
      field: 'Total Holiday Taken',
      headerName: 'Total Taken',
      minWidth: 115,
      headerClassName: 'super-app-theme--header',
      renderCell: (params) => (
        <Chip
          label={params.value ?? 0}
          color="primary"
          size="small"
          sx={{ fontWeight: 700, minWidth: 44 }}
        />
      ),
    },
    { field: 'Allowed Holiday', headerName: 'Allowed', minWidth: 90, headerClassName: 'super-app-theme--header' },
    {
      field: 'Balance / Excess',
      headerName: 'Balance / Excess',
      minWidth: 135,
      headerClassName: 'super-app-theme--header',
      renderCell: (params) => {
        const val = String(params.value || '');
        const isExcess = val.toLowerCase().includes('excess');
        return (
          <Chip
            label={val}
            color={isExcess ? 'error' : 'success'}
            size="small"
            variant="outlined"
          />
        );
      },
    },
    { field: 'DOJ', headerName: 'DOJ', minWidth: 110, headerClassName: 'super-app-theme--header' },
    { field: 'Emp Code', headerName: 'Emp Code', minWidth: 110, headerClassName: 'super-app-theme--header' },
    { field: 'Department', headerName: 'Department', minWidth: 130, headerClassName: 'super-app-theme--header' },
    ...empHolList.map((h): GridColDef => ({
      field: h.title || h.dateKey,
      headerName: h.title || h.dateKey,
      minWidth: 115,
      headerClassName: 'super-app-theme--header',
    })),
  ];

  const getEmployeeHolidayColumns = (): GridColDef[] => [
    { field: 'holidayName', headerName: 'Holiday Name', flex: 1.1, minWidth: 150, headerClassName: 'super-app-theme--header' },
    { field: 'holidayDate', headerName: 'Date', flex: 0.8, minWidth: 105, headerClassName: 'super-app-theme--header' },
    { field: 'employeeName', headerName: 'Employee Name', flex: 1.2, minWidth: 160, headerClassName: 'super-app-theme--header' },
    { field: 'employeeCode', headerName: 'Emp Code', flex: 0.7, minWidth: 100, headerClassName: 'super-app-theme--header' },
    { field: 'attendanceStatus', headerName: 'Attendance', flex: 0.9, minWidth: 115, headerClassName: 'super-app-theme--header' },
    { field: 'attendanceUnit', headerName: 'Unit', flex: 0.5, minWidth: 70, headerClassName: 'super-app-theme--header' },
    { field: 'punchIn', headerName: 'Punch In', flex: 0.7, minWidth: 90, headerClassName: 'super-app-theme--header' },
    { field: 'leaveType', headerName: 'Leave Type', flex: 0.8, minWidth: 100, headerClassName: 'super-app-theme--header' },
    {
      field: 'leaveStatus',
      headerName: 'Leave Status',
      flex: 0.9,
      minWidth: 130,
      headerClassName: 'super-app-theme--header',
      renderCell: (params) => {
        const val = String(params.value || 'Not Applied');
        const lower = val.toLowerCase();
        let color: 'success' | 'warning' | 'error' | 'default' = 'default';
        if (lower.includes('approv')) color = 'success';
        else if (lower.includes('pend')) color = 'warning';
        else if (lower.includes('reject')) color = 'error';
        return <Chip label={val} color={color} size="small" variant={color === 'default' ? 'outlined' : 'filled'} />;
      },
    },
  ];

  return (
    <ThemeProvider theme={responsiveTheme}>
      <Container maxWidth={false} disableGutters sx={{
        backgroundColor: settings.mode === 'dark' ? '#121212' : '#f4f6f9',
        minHeight: '100vh',
        padding: isMobile ? 1 : 3,
        overflowX: 'hidden'
      }}>
        <ToastContainer />

        {/* Form Dialog */}
        <Dialog
          open={showForm}
          onClose={handleCloseForm}
          fullWidth
          maxWidth="md"
          fullScreen={isMobile}
        >
          <DialogContent>
            <AddHolidayForm
              holiday={selectedHoliday}
              handleClose={handleCloseForm}
              holidays={activeTab === 'upcoming' ? holidays : pastHolidays}
              debouncedFetch={activeTab === 'upcoming' ? debouncedFetchUpcoming : debouncedFetchPast}
              isHalfDay={undefined}
            />
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog
          open={openDialog}
          onClose={handleCancelDelete}
          fullWidth
          maxWidth="xs"
        >
          <DialogTitle>Confirm Deletion</DialogTitle>
          <DialogContent>
            <Alert severity="warning">Are you sure you want to delete this holiday?</Alert>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleCancelDelete} color="primary">Cancel</Button>
            <Button onClick={handleConfirmDelete} color="error">Delete</Button>
          </DialogActions>
        </Dialog>

        {/* Snackbar for alerts */}
        <Snackbar
          open={openAlert}
          autoHideDuration={6000}
          onClose={() => setOpenAlert(false)}
          anchorOrigin={{ vertical: 'bottom', horizontal: isMobile ? 'center' : 'right' }}
        >
          <Alert onClose={() => setOpenAlert(false)} severity={alertSeverity} sx={{ width: '100%' }}>
            {alertMessage}
          </Alert>
        </Snackbar>

        {/* Header */}
        <Paper elevation={2} sx={{
          padding: isMobile ? 1.5 : 2,
          backgroundColor: settings.mode === 'dark' ? '#333' : 'white',
          borderRadius: '16px',
          boxShadow: '0 4px 6px rgba(0,0,0,0.05)',
          marginBottom: 3,
          display: 'flex',
          flexDirection: isMobile ? 'column' : 'row',
          justifyContent: 'space-between',
          alignItems: isMobile ? 'flex-start' : 'center',
          gap: isMobile ? 2 : 0
        }}>
          <Box>
            <Typography variant="h4" gutterBottom sx={{
              color: settings.mode === 'dark' ? 'white' : '#2c3ce3',
              fontWeight: 700,
              marginBottom: 1
            }}>
              Holiday Management
            </Typography>
            <Typography variant="subtitle1" sx={{
              color: settings.mode === 'dark' ? 'white' : '#64e0e2',
              fontWeight: 'bolder',
            }}>
              Dashboard / {activeTab === 'upcoming' ? 'Upcoming Holidays' : activeTab === 'past' ? 'Past Holidays' : `All Employees Holidays (${empHolYear})`}
            </Typography>
            <Box mt={1} display="flex" gap={1} alignItems="center">
              <Chip label={`Total: ${activeTab === 'upcoming' ? total : activeTab === 'past' ? pastTotal : empHolViewMode === 'summary' ? empHolMatrixRows.length : empHolRows.length}`} color="primary" />
              <Chip label={`Showing: ${activeTab === 'upcoming' ? (filteredHoliday.length > 0 ? filteredHoliday.length : holidays.length) : activeTab === 'past' ? (filteredPastHoliday.length > 0 ? filteredPastHoliday.length : pastHolidays.length) : empHolViewMode === 'summary' ? filteredMatrixRows.length : filteredEmpHolRows.length}`} />
            </Box>
          </Box>
          <Box display="flex" gap={1.5} flexWrap="wrap" alignItems="center" sx={{ alignSelf: isMobile ? 'stretch' : 'auto' }}>
            <ModuleAccessButton
              title="Holidays"
              label="Access"
              permissionKeys={['holidays.manage', 'holidays.export', 'holidays.delete']}
            />
            {!hasExplicitDeny('holidays.export') && (hasExplicitAllow('holidays.export') || userRole === '1') && (
              <Button
                variant="contained"
                startIcon={exporting ? <CircularProgress size={18} color="inherit" /> : <FileDownloadIcon />}
                onClick={() => handleExportExcel(empHolYear)}
                disabled={exporting}
                sx={{
                  padding: isMobile ? '8px 12px' : '10px 20px',
                  fontSize: isMobile ? '0.85rem' : '1rem',
                  background: 'linear-gradient(90deg, #16a34a 0%, #22c55e 100%)',
                  color: 'white',
                  boxShadow: '0 6px 18px rgba(22,163,74,0.22)',
                  '&:hover': { transform: 'translateY(-2px)', boxShadow: '0 8px 22px rgba(22,163,74,0.28)' }
                }}
              >
                {exporting ? 'Exporting...' : `Export ${empHolYear} Holidays (Excel)`}
              </Button>
            )}
            {!hasExplicitDeny('holidays.manage') && (hasExplicitAllow('holidays.manage') || userRole === '1') && activeTab === 'upcoming' && (
              <Button variant="contained" startIcon={<AddIcon />} onClick={handleHolidayAddClick} sx={{
                padding: isMobile ? '8px 12px' : '10px 20px',
                fontSize: isMobile ? '0.85rem' : '1rem',
                alignSelf: isMobile ? 'stretch' : 'auto',
                background: 'linear-gradient(90deg, #2c3ce3 0%, #64e0e2 100%)',
                color: 'white',
                boxShadow: '0 6px 18px rgba(44,60,227,0.18)',
                '&:hover': { transform: 'translateY(-2px)', boxShadow: '0 8px 22px rgba(44,60,227,0.22)' }
              }}>
                Add New Holiday
              </Button>
            )}
          </Box>
        </Paper>

        {/* Holiday Policy Info Card */}
        <HolidayPolicyInfo />

        {/* Tabs for Upcoming vs Past Holidays */}
        <Paper elevation={1} sx={{
          marginBottom: 2,
          backgroundColor: settings.mode === 'dark' ? '#333' : 'white',
          borderRadius: '16px',
          overflow: 'hidden'
        }}>
          <Tabs
            value={activeTab}
            onChange={handleTabChange}
            variant={isMobile ? "fullWidth" : "standard"}
            sx={{
              '& .MuiTabs-indicator': {
                backgroundColor: '#2c3ce3',
                height: 3
              },
              '& .MuiTab-root.Mui-selected': {
                color: settings.mode === 'dark' ? 'white' : '#2c3ce3',
                fontWeight: 'bold'
              }
            }}
          >
            <Tab label="Upcoming Holidays" value="upcoming" />
            <Tab label="Past Holidays" value="past" />
            {userRole === '1' && (
              <Tab label={`All Employees Holidays (${empHolYear})`} value="employees" />
            )}
          </Tabs>
        </Paper>

        {/* Search / Filter Bar */}
        <Paper elevation={1} sx={{
          marginBottom: 3,
          padding: isMobile ? 2 : 3,
          backgroundColor: settings.mode === 'dark' ? '#333' : 'white',
          borderRadius: '16px',
        }}>
          {activeTab === 'employees' && userRole === '1' ? (
            <Box>
              <Grid container spacing={2} alignItems="center">
                <Grid item xs={12} sm={6} md={2}>
                  <TextField
                    select
                    fullWidth
                    label="View Mode"
                    size={isMobile ? "small" : "medium"}
                    value={empHolViewMode}
                    onChange={(e) => setEmpHolViewMode(e.target.value as 'summary' | 'details')}
                  >
                    <MenuItem value="summary">Employee Count (A–Z)</MenuItem>
                    <MenuItem value="details">Holiday-wise Details</MenuItem>
                  </TextField>
                </Grid>
                <Grid item xs={12} sm={6} md={2}>
                  <TextField
                    select
                    fullWidth
                    label="Year"
                    size={isMobile ? "small" : "medium"}
                    value={empHolYear}
                    onChange={(e) => setEmpHolYear(Number(e.target.value))}
                  >
                    {[2025, 2026, 2027].map((yr) => (
                      <MenuItem key={yr} value={yr}>{yr}</MenuItem>
                    ))}
                  </TextField>
                </Grid>
                {empHolViewMode === 'details' && (
                  <>
                    <Grid item xs={12} sm={6} md={2.5}>
                      <TextField
                        select
                        fullWidth
                        label="Holiday"
                        size={isMobile ? "small" : "medium"}
                        value={empHolFilterHoliday}
                        onChange={(e) => setEmpHolFilterHoliday(e.target.value)}
                      >
                        <MenuItem value="ALL">All Holidays ({empHolList.length})</MenuItem>
                        {empHolList.map((h) => (
                          <MenuItem key={`${h.dateKey}-${h.title}`} value={h.title}>
                            {h.title} ({h.dateKey})
                          </MenuItem>
                        ))}
                      </TextField>
                    </Grid>
                    <Grid item xs={12} sm={6} md={2.5}>
                      <TextField
                        select
                        fullWidth
                        label="Leave Status"
                        size={isMobile ? "small" : "medium"}
                        value={empHolFilterStatus}
                        onChange={(e) => setEmpHolFilterStatus(e.target.value)}
                      >
                        <MenuItem value="APPLIED_ONLY">Holiday / Leave Taken (Attendance)</MenuItem>
                        <MenuItem value="ALL">All (Applied + Not Applied)</MenuItem>
                        <MenuItem value="Not Applied">Not Applied</MenuItem>
                        <MenuItem value="Approved">Approved</MenuItem>
                        <MenuItem value="Pending">Pending</MenuItem>
                        <MenuItem value="Rejected">Rejected</MenuItem>
                      </TextField>
                    </Grid>
                  </>
                )}
                <Grid item xs={12} sm={6} md={empHolViewMode === 'summary' ? 5 : 3}>
                  <TextField
                    fullWidth
                    label="Search Employee / Code / Dept"
                    variant="outlined"
                    size={isMobile ? "small" : "medium"}
                    value={empHolKeyword}
                    onChange={(e) => setEmpHolKeyword(e.target.value)}
                    InputProps={{
                      endAdornment: (
                        <InputAdornment position="end">
                          <SearchIcon />
                        </InputAdornment>
                      ),
                    }}
                  />
                </Grid>
                {empHolViewMode === 'summary' && (
                  <Grid item xs={12} sm={6} md={3}>
                    <Button
                      fullWidth
                      variant="contained"
                      startIcon={<FileDownloadIcon />}
                      disabled={empHolLoading || filteredMatrixRows.length === 0}
                      onClick={() => {
                        const exportRows = filteredMatrixRows.map((r: any) => {
                          const ordered: Record<string, any> = {
                            'Name (A-Z)': r.Name,
                            'Total Holiday Taken': r['Total Holiday Taken'],
                            'Allowed Holiday': r['Allowed Holiday'],
                            'Balance / Excess': r['Balance / Excess'],
                            DOJ: r.DOJ,
                            'Emp Code': r['Emp Code'],
                            Location: r.Location,
                            Department: r.Department,
                          };
                          for (const h of empHolList) {
                            const col = h.title || h.dateKey;
                            ordered[col] = r[col];
                          }
                          return ordered;
                        });
                        const wb = XLSX.utils.book_new();
                        const ws = XLSX.utils.json_to_sheet(exportRows);
                        ws['!cols'] = [
                          { wch: 24 }, { wch: 18 }, { wch: 15 }, { wch: 16 },
                          { wch: 12 }, { wch: 14 }, { wch: 14 }, { wch: 18 },
                          ...empHolList.map(() => ({ wch: 15 })),
                        ];
                        XLSX.utils.book_append_sheet(wb, ws, `Holiday Employees ${empHolYear}`);
                        const suffix = empHolLetter === 'ALL' ? 'All' : `Letter_${empHolLetter}`;
                        XLSX.writeFile(wb, `F2Fintech_Holiday_Employees_${empHolYear}_${suffix}.xlsx`);
                      }}
                      sx={{
                        py: isMobile ? 1 : 1.5,
                        background: 'linear-gradient(90deg, #16a34a 0%, #22c55e 100%)',
                        color: 'white',
                        fontWeight: 700,
                      }}
                    >
                      Download Excel ({filteredMatrixRows.length})
                    </Button>
                  </Grid>
                )}
              </Grid>

              {empHolViewMode === 'summary' && (
                <Box mt={2} display="flex" flexWrap="wrap" gap={0.5} alignItems="center">
                  <Chip
                    label="All (A-Z)"
                    size="small"
                    color={empHolLetter === 'ALL' ? 'primary' : 'default'}
                    variant={empHolLetter === 'ALL' ? 'filled' : 'outlined'}
                    onClick={() => setEmpHolLetter('ALL')}
                    sx={{ cursor: 'pointer', fontWeight: 700 }}
                  />
                  {'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((ltr) => (
                    <Chip
                      key={ltr}
                      label={ltr}
                      size="small"
                      color={empHolLetter === ltr ? 'primary' : 'default'}
                      variant={empHolLetter === ltr ? 'filled' : 'outlined'}
                      onClick={() => setEmpHolLetter(ltr)}
                      sx={{ cursor: 'pointer', minWidth: 28 }}
                    />
                  ))}
                </Box>
              )}
            </Box>
          ) : (
            <Grid container spacing={isMobile ? 2 : 3} alignItems="center">
              <Grid item xs={12} md={8}>
                <TextField
                  fullWidth
                  label={activeTab === 'upcoming' ? "Search Upcoming Holidays" : "Search Past Holidays"}
                  variant="outlined"
                  size={isMobile ? "small" : "medium"}
                  value={activeTab === 'upcoming' ? upKeyword : pastKeyword}
                  onChange={activeTab === 'upcoming' ? handleUpSearchChange : handlePastSearchChange}
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">
                        <SearchIcon />
                      </InputAdornment>
                    ),
                  }}
                />
              </Grid>
            </Grid>
          )}
        </Paper>

        {/* Data Grid */}
        <Paper elevation={3} sx={{
          height: isMobile ? 400 : 600,
          width: '100%',
          backgroundColor: settings.mode === 'dark' ? '#333' : 'white',
          borderRadius: '16px',
          boxShadow: '0 4px 10px rgba(0,0,0,0.08)',
          overflow: 'hidden'
        }}>
          {activeTab === 'employees' && userRole === '1' ? (
            <DataGrid
              sx={{
                '& .super-app-theme--header': {
                  fontSize: isMobile ? 13 : 15,
                  fontWeight: 700,
                  backgroundColor: settings.mode === 'dark' ? '#444' : '#2c3ce3',
                  color: 'white',
                  textTransform: 'uppercase',
                },
                '& .MuiDataGrid-cell': {
                  fontSize: isMobile ? 12 : 14,
                  fontWeight: 500,
                  backgroundColor: settings.mode === 'dark' ? '#333' : 'white',
                  padding: isMobile ? '8px 4px' : '12px 8px',
                },
              }}
              components={{
                Toolbar: isMobile ? undefined : GridToolbar,
                NoRowsOverlay,
              }}
              loading={empHolLoading}
              rows={empHolViewMode === 'summary' ? filteredMatrixRows : filteredEmpHolRows}
              columns={empHolViewMode === 'summary' ? getMatrixSummaryColumns() : getEmployeeHolidayColumns()}
              getRowId={(row) => row.id}
              pageSizeOptions={[10, 25, 50, 100]}
              initialState={{
                pagination: {
                  paginationModel: { pageSize: 25 },
                },
              }}
              disableRowSelectionOnClick
              autoHeight={false}
              disableColumnMenu={isMobile}
            />
          ) : activeTab === 'upcoming' ? (
            <DataGrid
              sx={{
                '& .super-app-theme--header': {
                  fontSize: isMobile ? 14 : 16,
                  fontWeight: 700,
                  backgroundColor: settings.mode === 'dark' ? '#444' : '#2c3ce3',
                  color: 'white',
                  textTransform: 'uppercase',
                },
                '& .MuiDataGrid-cell': {
                  fontSize: isMobile ? 12 : 14,
                  fontWeight: 500,
                  backgroundColor: settings.mode === 'dark' ? '#333' : 'white',
                  padding: isMobile ? '8px 4px' : '16px 8px',
                },
                '& .MuiDataGrid-row': {
                  '&:nth-of-type(odd)': {
                    backgroundColor: settings.mode === 'dark' ? '#444' : 'rgba(44, 60, 227, 0.05)',
                    color: settings.mode === 'dark' ? 'white' : 'black',
                  },
                  '&:nth-of-type(even)': {
                    backgroundColor: settings.mode === 'dark' ? '#333' : 'white',
                    color: settings.mode === 'dark' ? 'white' : 'black',
                  },
                  '&:hover': {
                    backgroundColor: settings.mode === 'dark' ? '#555' : 'rgba(44, 60, 227, 0.1)',
                    color: 'black',
                  },
                },
                '& .MuiDataGrid-columnHeaders': {
                  fontSize: isMobile ? 14 : 16,
                },
                '& .MuiDataGrid-footerContainer': {
                  fontSize: isMobile ? 12 : 14,
                }
              }}
              components={{
                Toolbar: isMobile ? undefined : GridToolbar,
                NoRowsOverlay
              }}
              loading={loading}
              rows={filteredHoliday.length > 0 ? filteredHoliday : holidays}
              columns={getColumns()}
              getRowId={(row) => row._id}
              paginationMode="server"
              rowCount={total}
              onPaginationModelChange={handleUpPaginationChange}
              pageSizeOptions={[5, 10, 20, 30]}
              initialState={{
                pagination: {
                  paginationModel: { pageSize: isMobile ? 5 : 10 },
                },
              }}
              paginationModel={{ page: upPage - 1, pageSize: upLimit }}
              disableRowSelectionOnClick
              autoHeight={false}
              disableColumnMenu={isMobile}
            />
          ) : (
            <DataGrid
              sx={{
                '& .super-app-theme--header': {
                  fontSize: isMobile ? 14 : 16,
                  fontWeight: 700,
                  backgroundColor: settings.mode === 'dark' ? '#444' : '#2c3ce3',
                  color: 'white',
                  textTransform: 'uppercase',
                },
                '& .MuiDataGrid-cell': {
                  fontSize: isMobile ? 12 : 14,
                  fontWeight: 500,
                  backgroundColor: settings.mode === 'dark' ? '#333' : 'white',
                  padding: isMobile ? '8px 4px' : '16px 8px',
                },
                '& .MuiDataGrid-row': {
                  '&:nth-of-type(odd)': {
                    backgroundColor: settings.mode === 'dark' ? '#444' : 'rgba(44, 60, 227, 0.05)',
                    color: settings.mode === 'dark' ? 'white' : 'black',
                  },
                  '&:nth-of-type(even)': {
                    backgroundColor: settings.mode === 'dark' ? '#333' : 'white',
                    color: settings.mode === 'dark' ? 'white' : 'black',
                  },
                  '&:hover': {
                    backgroundColor: settings.mode === 'dark' ? '#555' : 'rgba(44, 60, 227, 0.1)',
                    color: 'black',
                  },
                },
                '& .MuiDataGrid-columnHeaders': {
                  fontSize: isMobile ? 14 : 16,
                },
                '& .MuiDataGrid-footerContainer': {
                  fontSize: isMobile ? 12 : 14,
                }
              }}
              components={{
                Toolbar: isMobile ? undefined : GridToolbar,
                NoRowsOverlay
              }}
              loading={loading}
              rows={filteredPastHoliday.length > 0 ? filteredPastHoliday : pastHolidays}
              columns={getColumns()}
              getRowId={(row) => row._id}
              paginationMode="server"
              rowCount={pastTotal}
              onPaginationModelChange={handlePastPaginationChange}
              pageSizeOptions={[5, 10, 20, 30]}
              initialState={{
                pagination: {
                  paginationModel: { pageSize: isMobile ? 5 : 10 },
                },
              }}
              paginationModel={{ page: pastPage - 1, pageSize: pastLimit }}
              disableRowSelectionOnClick
              autoHeight={false}
              disableColumnMenu={isMobile}
            />
          )}
        </Paper>
      </Container>
    </ThemeProvider>
  );
}
