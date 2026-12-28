'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useRouter } from 'next/navigation';
import {
    Box,
    Grid,
    Typography,
    TextField,
    Button,
    Dialog,
    DialogContent,
    Autocomplete,
    Chip,
    IconButton,
    InputAdornment,
    Paper,
    alpha,
    useTheme,
} from '@mui/material';
import FormControl from '@mui/material/FormControl';
import SearchIcon from '@mui/icons-material/Search';
import CloseIcon from '@mui/icons-material/Close';
import PersonOffIcon from '@mui/icons-material/PersonOff';
import {
    fetchEmployees,
    resetEmployees,
    deleteEmployees,
} from '../redux/features/employees/employeesSlice';
import { fetchDesignations } from '@/redux/features/designation/designationSlice';
import Loader from '../components/loader/loader';
import EmployeeForm from '@/components/employee/EmployeeForm';
import EmployeeCard from '@/components/employee/EmployeeCard';
import ExEmployeeDetailsModal from '@/components/employee/ExEmployeeDetailsModal';
import { utility } from '@/utility';
import { getLeavingDateSource, resolveExEmployeeLeavingDate } from '@/utility/exEmployeeDate';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { RootState } from '@/redux/store';
import useDebounce from '@/utility/debounce/useDebounce';

const { isTokenExpired } = utility();

export default function DeletedEmployeeGrid() {
    const dispatch = useDispatch();
    const { deletedEmployees, hasMore, loading, error } = useSelector(
        (state: RootState) => state.employees
    );
    const { designations } = useSelector((state: RootState) => state.designations);

    const [showForm, setShowForm] = useState(false);
    const [userRole, setUserRole] = useState('');
    const [selectedEmployee, setSelectedEmployee] = useState(null);
    const [selectedExEmployee, setSelectedExEmployee] = useState<any>(null);
    const [searchName, setSearchName] = useState('');
    const [selectedDesignation, setSelectedDesignation] = useState('');
    const [page, setPage] = useState(1);

    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const router = useRouter();
    const theme = useTheme();
    const isDark = theme.palette.mode === 'dark';
    const hasFilters = Boolean(searchName.trim() || selectedDesignation);

    const sortedDeletedEmployees = useMemo(() => {
        const getSortTime = (record: any) => {
            const raw = resolveExEmployeeLeavingDate(record);
            const ts = raw ? new Date(raw).getTime() : NaN;

            return Number.isNaN(ts) ? NaN : ts;
        };

        return [...deletedEmployees].sort((a: any, b: any) => {
            const ta = getSortTime(a);
            const tb = getSortTime(b);
            const aHas = !Number.isNaN(ta);
            const bHas = !Number.isNaN(tb);

            if (aHas && bHas && ta !== tb) return tb - ta;
            if (aHas !== bHas) return aHas ? -1 : 1;

            const ca = a?.createdAt ? new Date(a.createdAt).getTime() : 0;
            const cb = b?.createdAt ? new Date(b.createdAt).getTime() : 0;
            if (ca !== cb) return cb - ca;

            return String(b?._id || '').localeCompare(String(a?._id || ''));
        });
    }, [deletedEmployees]);

    const capitalizeWords = (name: string) => {
        if (!name) return '';
        return name
            .split(' ')
            .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
            .join(' ');
    };

    useEffect(() => {
        if (isTokenExpired(token)) {
            localStorage.removeItem('token');
            router.push('/login');
        } else {
            if (userRole === '') {
                const user = JSON.parse(localStorage.getItem('user') || '{}');
                setUserRole(user.role);
            }
        }
    }, [token, userRole, router]);

    useEffect(() => {
        dispatch(fetchDesignations({ page: 1, limit: 0, keyword: '' }));
        dispatch(deleteEmployees({ page: 1, limit: 12, search: '', designation: '' }));
    }, [dispatch]);

    const handleScroll = useCallback(() => {
        if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 500 && !loading && hasMore) {
            setPage((prevPage) => {
                const nextPage = prevPage + 1;
                dispatch(deleteEmployees({ page: nextPage, limit: 12, search: searchName, designation: selectedDesignation }));
                return nextPage;
            });
        }
    }, [loading, hasMore, searchName, selectedDesignation, dispatch]);

    useEffect(() => {
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, [handleScroll]);

    const handleAddEmployeeClick = () => {
        setSelectedEmployee(null);
        setShowForm(true);
    };

    const handleEditEmployeeClick = (employee: any) => {
        setSelectedEmployee(employee.employee_data);
        setShowForm(true);
    };

    const handleDelete = async (id: string) => {
        const confirmDelete = confirm('Are you sure you want to restore this employee?');
        if (!confirmDelete) return;

        try {
            const response = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/employees/restore/${id}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
            });

            if (response.ok) {
                dispatch(resetEmployees());
                dispatch(deleteEmployees({ page: 1, limit: 12, search: '', designation: '' }));
                toast.success('Employee restored successfully.');
            } else {
                const errorResult = await response.json();
                toast.error(`Failed to delete employee: ${errorResult.message}`);
            }
        } catch (error) {
            toast.error('Error deleting employee. Please try again.');
        }
    };

    const handleClose = () => {
        setShowForm(false);
    };

    const debouncedSearchName = useDebounce(searchName, 500);
    const debouncedDesignation = useDebounce(selectedDesignation, 500);

    useEffect(() => {
        if (debouncedSearchName !== '' || debouncedDesignation !== '') {
            setPage(1);
            dispatch(resetEmployees());
            dispatch(
                deleteEmployees({
                    page: 1,
                    limit: 12,
                    search: debouncedSearchName,
                    designation: debouncedDesignation,
                })
            );
        } else {
            // Re-fetch default data when filters are cleared
            setPage(1);
            dispatch(resetEmployees());
            dispatch(deleteEmployees({ page: 1, limit: 12, search: '', designation: '' }));
        }
    }, [debouncedSearchName, debouncedDesignation, dispatch]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const searchValue = e.target.value;

        setSelectedDesignation('');
        setSearchName(searchValue);
        if (searchValue === '') {
            setPage(1);
            dispatch(resetEmployees());
            dispatch(deleteEmployees({ page: 1, limit: 12, search: '', designation: '' }));
        }
    };

    const handleDesignationChange = (e: any, newValue: string | null) => {
        const designationValue = newValue;

        setSearchName('');
        setSelectedDesignation(designationValue === null ? '' : designationValue);
        if (designationValue === '') {
            setPage(1);
            dispatch(resetEmployees());
            dispatch(deleteEmployees({ page: 1, limit: 12, search: '', designation: '' }));
        }
    };

    return (
        <>
            <ToastContainer position="top-center" autoClose={3000} />
            <Box sx={{ flexGrow: 1, padding: 2 }}>
                <ExEmployeeDetailsModal
                    open={Boolean(selectedExEmployee)}
                    onClose={() => setSelectedExEmployee(null)}
                    record={selectedExEmployee}
                    onRestore={handleDelete}
                    userRole={userRole}
                />
                <Dialog open={showForm} onClose={handleClose} fullWidth maxWidth="md">
                    <DialogContent>
                        <EmployeeForm
                            employee={selectedEmployee}
                            handleClose={handleClose}
                            employees={deletedEmployees}
                        />
                    </DialogContent>
                </Dialog>
                {/* Page Header */}
                <Box
                    display="flex"
                    justifyContent="space-between"
                    alignItems={{ xs: 'flex-start', sm: 'center' }}
                    flexDirection={{ xs: 'column', sm: 'row' }}
                    gap={1.5}
                    mb={3}
                >
                    <Box>
                        <Box display="flex" alignItems="center" gap={1.5} flexWrap="wrap">
                            <Typography variant="h4" fontWeight={700} sx={{ lineHeight: 1.2 }}>
                                Ex-Employees
                            </Typography>
                            <Chip
                                label={`${deletedEmployees.length} ${deletedEmployees.length === 1 ? 'record' : 'records'}${hasMore ? '+' : ''}`}
                                size="small"
                                sx={{
                                    fontWeight: 700,
                                    bgcolor: alpha(theme.palette.error.main, isDark ? 0.2 : 0.1),
                                    color: isDark ? theme.palette.error.light : theme.palette.error.dark,
                                    border: '1px solid',
                                    borderColor: alpha(theme.palette.error.main, 0.22),
                                }}
                            />
                        </Box>
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                            Dashboard / Ex-Employees — click any card to view or update Date of Leaving
                        </Typography>
                    </Box>
                </Box>

                {/* Filter Toolbar */}
                <Paper
                    elevation={0}
                    sx={{
                        p: 2,
                        mb: 3,
                        borderRadius: 3,
                        border: '1px solid',
                        borderColor: 'divider',
                        bgcolor: isDark ? alpha('#fff', 0.02) : 'background.paper',
                    }}
                >
                    <Grid container spacing={2} alignItems="center">
                        <Grid item xs={12} md={6}>
                            <TextField
                                fullWidth
                                size="small"
                                label="Search by Employee Name"
                                variant="outlined"
                                value={searchName}
                                onChange={handleInputChange}
                                InputProps={{
                                    startAdornment: (
                                        <InputAdornment position="start">
                                            <SearchIcon fontSize="small" color="action" />
                                        </InputAdornment>
                                    ),
                                    endAdornment: searchName ? (
                                        <InputAdornment position="end">
                                            <IconButton
                                                size="small"
                                                aria-label="clear search"
                                                onClick={() => {
                                                    setSearchName('');
                                                    setPage(1);
                                                    dispatch(resetEmployees());
                                                    dispatch(deleteEmployees({ page: 1, limit: 12, search: '', designation: '' }));
                                                }}
                                            >
                                                <CloseIcon fontSize="small" />
                                            </IconButton>
                                        </InputAdornment>
                                    ) : null,
                                }}
                            />
                        </Grid>
                        <Grid item xs={12} md={6}>
                            <FormControl fullWidth>
                                <Autocomplete
                                    id="designation-select"
                                    size="small"
                                    options={designations.map((designation) => designation.title).sort()}
                                    getOptionLabel={(option) => option}
                                    renderInput={(params) => (
                                        <TextField {...params} label="Filter by Designation" variant="outlined" />
                                    )}
                                    value={selectedDesignation || null}
                                    onChange={handleDesignationChange}
                                />
                            </FormControl>
                        </Grid>
                    </Grid>
                </Paper>

                {/* Cards Grid */}
                {error ? (
                    <Paper
                        elevation={0}
                        sx={{
                            p: 4,
                            borderRadius: 3,
                            border: '1px solid',
                            borderColor: 'error.light',
                            textAlign: 'center',
                        }}
                    >
                        <Typography color="error" fontWeight={600}>
                            Error: {error}
                        </Typography>
                    </Paper>
                ) : deletedEmployees.length === 0 && !loading ? (
                    <Paper
                        elevation={0}
                        sx={{
                            py: 8,
                            px: 3,
                            borderRadius: 3,
                            border: '1px dashed',
                            borderColor: 'divider',
                            textAlign: 'center',
                            bgcolor: isDark ? alpha('#fff', 0.02) : alpha('#000', 0.01),
                        }}
                    >
                        <Box
                            sx={{
                                width: 64,
                                height: 64,
                                mx: 'auto',
                                mb: 2,
                                borderRadius: '50%',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                bgcolor: alpha(theme.palette.error.main, isDark ? 0.16 : 0.08),
                                color: 'error.main',
                            }}
                        >
                            <PersonOffIcon sx={{ fontSize: 32 }} />
                        </Box>
                        <Typography variant="h6" fontWeight={700}>
                            No ex-employees found
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, mb: hasFilters ? 2 : 0 }}>
                            {hasFilters
                                ? 'No archived employees match your current search or designation filter.'
                                : 'Employees moved to Ex-Employees will appear here.'}
                        </Typography>
                        {hasFilters && (
                            <Button
                                variant="outlined"
                                size="small"
                                onClick={() => {
                                    setSearchName('');
                                    setSelectedDesignation('');
                                    setPage(1);
                                    dispatch(resetEmployees());
                                    dispatch(deleteEmployees({ page: 1, limit: 12, search: '', designation: '' }));
                                }}
                                sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
                            >
                                Clear Filters
                            </Button>
                        )}
                    </Paper>
                ) : (
                    <Grid container spacing={3}>
                        {sortedDeletedEmployees.map((employee: any) => (
                            <Grid item xs={12} sm={6} md={4} lg={3} key={employee._id}>
                                <EmployeeCard
                                    employee={employee.employee_data}
                                    id={employee._id}
                                    capitalizeWords={capitalizeWords}
                                    handleEditEmployeeClick={() => handleEditEmployeeClick(employee)}
                                    handleDelete={handleDelete}
                                    deletedEmployee={true}
                                    leavingDate={resolveExEmployeeLeavingDate(employee)}
                                    leavingDateSource={getLeavingDateSource(employee)}
                                    onViewDetails={() => setSelectedExEmployee(employee)}
                                />
                            </Grid>
                        ))}
                    </Grid>
                )}
                {loading && <Loader />}
            </Box>
        </>
    );
}
