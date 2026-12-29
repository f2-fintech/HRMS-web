'use client'

import React, { useState, useEffect, useRef } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { fetchConfiguration } from '@/utility/setting-configuration/settingConfig';
import {
    addPunch,
    fetchTotalWorkingHours,
    fetchPunchByEmployeeAndDate,
    updatePunch
} from '@/redux/features/punches/punchesSlice'
import type { RootState } from '@/redux/store'
import useRouterWithMount from '@/utility/useRouterWithMount';
import { useSettings } from '@/@core/hooks/useSettings';
import { useRouter } from 'next/navigation'
import Snackbar from '@mui/material/Snackbar'
import MuiAlert from '@mui/material/Alert'
import imageCompression from 'browser-image-compression'
import { socket } from '@/utility/socket';
import { detectFaceInImage } from '@/utility/faceDetection'
import type { FaceCheckStatus } from '@/utility/faceDetection'

interface PunchInOutProps {
    selectedDate: string
    selectedEmployeeId?: string
    disablePunch?: boolean
}

interface ContactEntry {
    personName: string
    contact: string
    status: 'SUCCESS' | 'FAIL'
}

// const WHITELIST_EMPLOYEE_IDS = [
//     '66bca8d72f1270380b77ab12',
//     '66c881fe269ecefff3411649',
//     '66bca6192f1270380b77aac5',
//     '66bc8bfe2f1270380b77a920',
//     '69f05869f9659e84d84aaacb',


//     '69f05869f9659e84d84aaacb',
//     '66c6f6d7258826c691d894e0',
//     '66c98c96269ecefff34126b9',
//     '69df1d581f85de2bfcef7ee8',
//     '6a420106be086a0676598d9e',
//     '681ddea86b6892f37f901890',
//     '696f74810a625c190684c6f5',
//     '6a38c759faa94b723931bca5',
//     '6a54bdac51196b767850dc37',
//     '6a434608e73b67d9fe490eb2',
//     '66bf020e2f1270380b77ad5b',
//     '66bed43b2f1270380b77ab52',
// ];

const formatTime = (obj: any) => {
    return `${obj?.h || obj?.hours || 0}h ${obj?.m || obj?.minutes || 0}m ${obj?.s || obj?.seconds || 0}s`;
};

const toSeconds = (obj: any): number => {
    if (!obj) return 0
    const h = obj?.h ?? obj?.hours ?? 0
    const m = obj?.m ?? obj?.minutes ?? 0
    const s = obj?.s ?? obj?.seconds ?? 0
    return h * 3600 + m * 60 + s
}

const parseTimeToSeconds = (timeStr: string): number | null => {
    if (!timeStr || typeof timeStr !== 'string') return null;
    const clean = timeStr.trim();
    const match = clean.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?$/i);
    if (!match) return null;

    let hours = parseInt(match[1], 10);
    const minutes = parseInt(match[2], 10);
    const seconds = match[3] ? parseInt(match[3], 10) : 0;
    const ampm = match[4]?.toUpperCase();

    if (ampm === 'PM' && hours < 12) hours += 12;
    if (ampm === 'AM' && hours === 12) hours = 0;

    return hours * 3600 + minutes * 60 + seconds;
};

const calculateDuration = (startTime: string, endTime: string): string => {
    const inSeconds = parseTimeToSeconds(startTime);
    const outSeconds = parseTimeToSeconds(endTime);
    if (inSeconds === null || outSeconds === null) return '00h 00m 00s';

    let diff = outSeconds - inSeconds;
    if (diff < 0) diff += 24 * 3600;

    const hours = Math.floor(diff / 3600);
    const minutes = Math.floor((diff % 3600) / 60);
    const seconds = Math.floor(diff % 60);

    return `${hours.toString().padStart(2, '0')}h ${minutes.toString().padStart(2, '0')}m ${seconds.toString().padStart(2, '0')}s`;
};

const parsePunchInTimestamp = (dateStr: string, timeStr: string): number => {
    if (!dateStr || !timeStr) return Date.now();
    const cleanTime = timeStr.trim();
    const match = cleanTime.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?$/i);
    if (match) {
        let h = parseInt(match[1], 10);
        const m = parseInt(match[2], 10);
        const s = match[3] ? parseInt(match[3], 10) : 0;
        const ampm = match[4]?.toUpperCase();
        if (ampm === 'PM' && h < 12) h += 12;
        if (ampm === 'AM' && h === 12) h = 0;
        const d = new Date(dateStr);
        if (!isNaN(d.getTime())) {
            d.setHours(h, m, s, 0);
            return d.getTime();
        }
    }
    const iso = new Date(`${dateStr}T${cleanTime}`);
    if (!isNaN(iso.getTime())) return iso.getTime();
    const fallback = new Date(`${dateStr} ${cleanTime}`);
    if (!isNaN(fallback.getTime())) return fallback.getTime();
    return Date.now();
};




const ImageLightbox: React.FC<{ src: string; onClose: () => void }> = ({ src, onClose }) => (
    <div onClick={onClose} style={{
        position: 'fixed', inset: 0, zIndex: 10001,
        background: 'rgba(0,0,0,0.92)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: 20, cursor: 'zoom-out'
    }}>
        <button
            onClick={onClose}
            style={{
                position: 'absolute', top: 18, right: 18,
                background: 'rgba(255,255,255,0.15)', border: 'none', color: '#fff',
                width: 36, height: 36, borderRadius: '50%', fontSize: 18, cursor: 'pointer'
            }}
        >✕</button>
        <img
            src={src}
            alt="Full view"
            onClick={e => e.stopPropagation()}
            style={{ maxWidth: '95%', maxHeight: '95%', objectFit: 'contain', borderRadius: 10 }}
        />
    </div>
)

const WorkingHoursModal: React.FC<{ totalWorkingHours: any; selectedDate: string; onClose: () => void; punch: any }> = ({
    totalWorkingHours,
    selectedDate,
    onClose,
    punch,
}) => {

    const [selectedPunch, setSelectedPunch] = React.useState<any>(null);
    const [lightboxSrc, setLightboxSrc] = React.useState<string | null>(null);

    const [, setTick] = React.useState(0)
    React.useEffect(() => {
        const interval = setInterval(() => setTick(t => t + 1), 1000)
        return () => clearInterval(interval)
    }, [])

    const getLiveTotalTime = (p: any): string => {
        if (p.punchOut) return p.totalTime || '00h 00m 00s'

        const nowStr = new Date().toLocaleTimeString('en-GB', {
            timeZone: 'Asia/Kolkata',
            hour12: false,
        })

        const startDate = new Date(`${selectedDate}T${p.punchIn}+05:30`)
        const endDate = new Date(`${selectedDate}T${nowStr}+05:30`)

        const diffSec = Math.max(0, Math.floor((endDate.getTime() - startDate.getTime()) / 1000))

        const h = Math.floor(diffSec / 3600)
        const m = Math.floor((diffSec % 3600) / 60)
        const s = diffSec % 60

        return `${h.toString().padStart(2, '0')}h ${m.toString().padStart(2, '0')}m ${s.toString().padStart(2, '0')}s`
    }

    const homeSec = toSeconds(totalWorkingHours?.HOME)
    const officeSec = toSeconds(totalWorkingHours?.OFFICE)
    const fieldSec = toSeconds(totalWorkingHours?.FIELD)
    const totalSec = homeSec + officeSec + fieldSec

    const pct = (sec: number) => totalSec > 0 ? Math.round((sec / totalSec) * 100) : 0
    const homeP = pct(homeSec)
    const officeP = pct(officeSec)
    const fieldP = 100 - homeP - officeP

    const slots = [
        { label: 'Home', icon: '🏠', value: formatTime(totalWorkingHours?.HOME), percent: homeP, color: '#10b981' },
        { label: 'Office', icon: '🏢', value: formatTime(totalWorkingHours?.OFFICE), percent: officeP, color: '#3b82f6' },
        { label: 'Field', icon: '🚶', value: formatTime(totalWorkingHours?.FIELD), percent: fieldP, color: '#f59e0b' },
    ]

    return (
        <>
            <div onClick={onClose} style={{
                position: 'fixed', inset: 0, zIndex: 9999,
                background: 'rgba(0,0,0,0.55)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                padding: '16px',
            }}>

                <div onClick={e => e.stopPropagation()} style={{
                    background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
                    borderRadius: '20px',
                    padding: '24px',
                    width: '100%',
                    maxWidth: '620px',
                    boxShadow: '0 25px 60px rgba(0,0,0,0.5)',
                    border: '1px solid rgba(255,255,255,0.08)',
                }}>

                    {/* Header */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
                        <div style={{ fontSize: '14px', color: '#94a3b8' }}>{selectedDate}</div>
                        <button onClick={onClose} style={{ background: 'none', color: '#94a3b8' }}>✕</button>
                    </div>

                    {/* Cards */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
                        {slots.map(slot => (
                            <div key={slot.label} style={{ background: '#1e293b', padding: '10px', borderRadius: '10px' }}>
                                <div style={{ color: slot.color }}>{slot.icon} {slot.label}</div>
                                <div style={{ color: '#fff' }}>{slot.value}</div>
                            </div>
                        ))}
                    </div>

                    {/* Timeline */}
                    <div style={{ marginTop: '16px' }}>
                        <div style={{ color: '#94a3b8', marginBottom: '8px' }}>Activity Timeline</div>

                        {punch?.map((p: any, i: number) => (
                            <div key={i} style={{
                                background: '#020617',
                                borderRadius: '10px',
                                padding: '8px',
                                marginBottom: '6px',
                                display: 'flex',
                                justifyContent: 'space-between'
                            }}>
                                <div>
                                    <div style={{ color: '#fff' }}>
                                        {p.punchIn} → {p.punchOut || 'Running'}
                                    </div>
                                    <div style={{ color: '#64748b', fontSize: '11px' }}>{p.type}</div>

                                    {p.switchLogs?.length > 1 && (
                                        <div style={{ color: '#64748b', fontSize: '10px', marginTop: 4 }}>
                                            {p.switchLogs.map((s: any, idx: number) => (
                                                <span key={idx}>
                                                    {s.type}@{s.time}
                                                    {s.frontImage && (
                                                        <span
                                                            onClick={(e) => { e.stopPropagation(); setLightboxSrc(s.frontImage) }}
                                                            style={{ cursor: 'pointer', marginLeft: 2 }}
                                                            title="Front photo"
                                                        >📷F</span>
                                                    )}
                                                    {s.backImage && (
                                                        <span
                                                            onClick={(e) => { e.stopPropagation(); setLightboxSrc(s.backImage) }}
                                                            style={{ cursor: 'pointer', marginLeft: 2 }}
                                                            title="Back photo"
                                                        >📷B</span>
                                                    )}
                                                    {s.agenda && (
                                                        <span style={{ marginLeft: 2, color: '#94a3b8' }} title={s.agenda}>📝</span>
                                                    )}
                                                    {idx < p.switchLogs.length - 1 ? ' → ' : ''}
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                    <div style={{ color: '#22c55e' }}>{getLiveTotalTime(p)}</div>

                                    <span
                                        onClick={() => setSelectedPunch(p)}
                                        style={{
                                            cursor: 'pointer',
                                            fontSize: '13px',
                                            color: '#60a5fa',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '4px'
                                        }}
                                    >
                                        👁

                                        {p.punchInImage && (
                                            <span style={{
                                                fontSize: '10px',
                                                background: '#60a5fa20',
                                                color: '#60a5fa',
                                                padding: '2px 5px',
                                                borderRadius: '6px',
                                                fontWeight: 600
                                            }}>
                                                📷
                                            </span>
                                        )}

                                        {p.type === 'FIELD' && p.contacts?.length > 0 && (
                                            <span style={{
                                                fontSize: '10px',
                                                background: '#22c55e20',
                                                color: '#22c55e',
                                                padding: '2px 5px',
                                                borderRadius: '6px',
                                                fontWeight: 600
                                            }}>
                                                {p.contacts.length}
                                            </span>
                                        )}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div
                        style={{
                            marginTop: '16px',
                            padding: '12px',
                            background: '#020617',
                            borderRadius: '10px',
                            color: '#fff',
                        }}
                    >
                        <div style={{ fontWeight: 600, marginBottom: '8px' }}>
                            Type Switching Summary
                        </div>
                        {punch?.[punch.length - 1]?.switchLogs?.map((log: any, index: number) => (
                            <div
                                key={index}
                                style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    marginBottom: '6px',
                                    fontSize: '13px',
                                }}
                            >
                                <span>{log.time}</span>
                                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                    {log.type}
                                    {log.frontImage && (
                                        <img
                                            src={log.frontImage}
                                            alt="front"
                                            onClick={() => setLightboxSrc(log.frontImage)}
                                            style={{
                                                width: 26, height: 26, objectFit: 'cover',
                                                borderRadius: 6, cursor: 'zoom-in',
                                                border: '1px solid #334155'
                                            }}
                                        />
                                    )}
                                    {log.backImage && (
                                        <img
                                            src={log.backImage}
                                            alt="back"
                                            onClick={() => setLightboxSrc(log.backImage)}
                                            style={{
                                                width: 26, height: 26, objectFit: 'cover',
                                                borderRadius: 6, cursor: 'zoom-in',
                                                border: '1px solid #334155'
                                            }}
                                        />
                                    )}
                                    {log.agenda && (
                                        <span
                                            style={{ fontSize: 10, color: '#94a3b8', maxWidth: 100, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
                                            title={log.agenda}
                                        >
                                            📝 {log.agenda}
                                        </span>
                                    )}
                                </span>
                            </div>
                        ))}

                        <hr style={{ margin: '10px 0', borderColor: '#334155' }} />

                        <div style={{ fontWeight: 600 }}>
                            Total Working Time: {formatTime(totalWorkingHours?.total)}
                        </div>
                    </div>
                </div>


                {selectedPunch && (
                    <div
                        onClick={() => setSelectedPunch(null)}
                        style={{
                            position: 'fixed', inset: 0, zIndex: 10000,
                            background: 'rgba(0,0,0,0.5)',
                            display: 'flex', justifyContent: 'center', alignItems: 'center',
                            padding: 16,
                        }}
                    >
                        <div
                            onClick={e => e.stopPropagation()}
                            style={{
                                background: '#fff', borderRadius: 16, width: 340,
                                overflow: 'hidden', boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
                                fontFamily: 'inherit',
                            }}
                        >

                            <div style={{
                                padding: '14px 18px', borderBottom: '0.5px solid #e2e8f0',
                                display: 'flex', alignItems: 'center', gap: 10,
                            }}>
                                <div style={{
                                    width: 34, height: 34, borderRadius: '50%', background: '#FEF3C7',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                                }}>
                                    <span style={{ fontSize: 16 }}>🚶</span>
                                </div>
                                {/* <div style={{ flex: 1 }}>
                                    <div style={{ fontSize: 14, fontWeight: 500, color: '#0f172a' }}>Field Meetings</div>
                                    <div style={{ fontSize: 12, color: '#64748b' }}>
                                        {selectedPunch.contacts?.length || 0} contacts recorded
                                    </div>
                                </div> */}
                                <button
                                    onClick={() => setSelectedPunch(null)}
                                    style={{
                                        background: 'none', border: 'none', cursor: 'pointer',
                                        color: '#94a3b8', display: 'flex', alignItems: 'center', padding: 4,
                                    }}
                                >✕</button>
                            </div>

                            {/* Punch In Image */}
                            {selectedPunch.punchInImage && (
                                <div style={{ padding: '12px 18px 0' }}>
                                    <div style={{
                                        fontSize: 11,
                                        color: '#94a3b8',
                                        fontWeight: 500,
                                        marginBottom: 6,
                                        textTransform: 'uppercase',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-between'
                                    }}>
                                        <span>Punch In Photo</span>
                                        <span style={{ color: '#60a5fa', textTransform: 'none', fontWeight: 600, cursor: 'pointer' }}>
                                            🔍 View full
                                        </span>
                                    </div>
                                    <img
                                        src={selectedPunch.punchInImage}
                                        alt="Punch in location"
                                        onClick={() => setLightboxSrc(selectedPunch.punchInImage)}
                                        style={{
                                            width: '100%',
                                            maxHeight: 180,
                                            objectFit: 'cover',
                                            borderRadius: 8,
                                            border: '0.5px solid #e2e8f0',
                                            cursor: 'zoom-in'
                                        }}
                                    />
                                </div>
                            )}

                            {/* Contacts */}
                            <div style={{ padding: '12px 18px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                                {selectedPunch.contacts?.map((c: any, i: number) => {
                                    const initials = c.personName
                                        ?.split(' ').map((w: string) => w[0]).join('').toUpperCase().slice(0, 2) || '?'
                                    const isSuccess = c.status === 'SUCCESS'

                                    return (
                                        <div key={i} style={{
                                            display: 'flex', alignItems: 'center', gap: 10,
                                            padding: '10px 12px', background: '#f8fafc',
                                            borderRadius: 8, border: '0.5px solid #e2e8f0',
                                        }}>
                                            {/* Avatar */}
                                            <div style={{
                                                width: 34, height: 34, borderRadius: '50%', background: '#dbeafe',
                                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                fontSize: 12, fontWeight: 500, color: '#1d4ed8', flexShrink: 0,
                                            }}>
                                                {initials}
                                            </div>

                                            {/* Info */}
                                            <div style={{ flex: 1, minWidth: 0 }}>
                                                <div style={{
                                                    fontSize: 13, fontWeight: 500, color: '#0f172a',
                                                    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                                                }}>
                                                    {c.personName}
                                                </div>
                                                <div style={{ fontSize: 12, color: '#64748b' }}>{c.contact}</div>
                                                {c.agenda && (
                                                    <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }} title={c.agenda}>
                                                        📝 {c.agenda}
                                                    </div>
                                                )}

                                            </div>

                                            {/* Status badge */}
                                            <div style={{
                                                display: 'flex', alignItems: 'center', gap: 4,
                                                padding: '3px 8px', borderRadius: 99, flexShrink: 0,
                                                background: isSuccess ? '#f0fdf4' : '#fef2f2',
                                                border: `0.5px solid ${isSuccess ? '#bbf7d0' : '#fecaca'}`,
                                            }}>
                                                <span style={{ fontSize: 11, fontWeight: 500, color: isSuccess ? '#15803d' : '#dc2626' }}>
                                                    {isSuccess ? '✓ Success' : '✗ Failed'}
                                                </span>
                                            </div>

                                            {/* Meeting photo thumbnail (if present) */}
                                            {c.image && (
                                                <img
                                                    src={c.image}
                                                    alt="meeting"
                                                    onClick={() => setLightboxSrc(c.image)}
                                                    style={{
                                                        width: 32, height: 32, objectFit: 'cover',
                                                        borderRadius: 6, cursor: 'zoom-in',
                                                        border: '1px solid #e2e8f0', flexShrink: 0,
                                                    }}
                                                />
                                            )}

                                        </div>
                                    )
                                })}
                            </div>

                            {selectedPunch?.contacts?.some((c: any) => c.remarks) && (
                                <div style={{
                                    margin: '0 18px 12px',
                                    padding: '10px 12px',
                                    background: '#f8fafc',
                                    borderRadius: 8,
                                    border: '0.5px solid #e2e8f0'
                                }}>
                                    <div style={{
                                        fontSize: 11,
                                        color: '#94a3b8',
                                        fontWeight: 500,
                                        marginBottom: 4,
                                        textTransform: 'uppercase'
                                    }}>
                                        Remarks
                                    </div>

                                    <div style={{ fontSize: 13, color: '#0f172a' }}>
                                        {[...new Set(
                                            selectedPunch.contacts
                                                .map((c: any) => c.remarks)
                                                .filter(Boolean)
                                        )].join(', ')}
                                    </div>
                                </div>
                            )}

                            {/* Footer — success/fail summary + close */}
                            <div style={{
                                padding: '12px 18px', borderTop: '0.5px solid #e2e8f0',
                                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                            }}>
                                <div style={{ display: 'flex', gap: 12 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                                        <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#16a34a' }} />
                                        <span style={{ fontSize: 12, color: '#64748b' }}>
                                            {selectedPunch.contacts?.filter((c: any) => c.status === 'SUCCESS').length} success
                                        </span>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                                        <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#dc2626' }} />
                                        <span style={{ fontSize: 12, color: '#64748b' }}>
                                            {selectedPunch.contacts?.filter((c: any) => c.status === 'FAIL').length} failed
                                        </span>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setSelectedPunch(null)}
                                    style={{
                                        padding: '7px 16px', border: '0.5px solid #e2e8f0', borderRadius: 8,
                                        background: 'transparent', color: '#64748b', fontSize: 13, cursor: 'pointer',
                                    }}
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {lightboxSrc && (
                <ImageLightbox src={lightboxSrc} onClose={() => setLightboxSrc(null)} />
            )}
        </>
    )
}

// ─── Field Punch Out Modal ─────────────────────────────────────────────────────
const FieldPunchOutModal: React.FC<{
    onClose: () => void
    onSubmit: (contacts: ContactEntry[], remarks: string) => void
}> = ({ onClose, onSubmit }) => {
    const [contacts, setContacts] = useState<ContactEntry[]>([
        { personName: '', contact: '', status: 'SUCCESS' },
    ])
    const [remarks, setRemarks] = useState('')

    const addContact = () =>
        setContacts(prev => [...prev, { personName: '', contact: '', status: 'SUCCESS' }])

    const removeContact = (i: number) =>
        setContacts(prev => prev.filter((_, idx) => idx !== i))

    const updateContact = (i: number, field: keyof ContactEntry, value: string) =>
        setContacts(prev => prev.map((c, idx) => idx === i ? { ...c, [field]: value } : c))

    const handleSubmit = () => {

        // empty check
        // if (contacts.some(c => !c.personName.trim() || !c.contact.trim())) {
        //     alert('Please fill name and contact for all entries');
        //     return;
        // }

        // 🔥 number validation
        const invalid = contacts.find(c => !/^[6-9]\d{9}$/.test(c.contact));

        // if (invalid) {
        //     alert('Enter valid 10-digit mobile number');
        //     return;
        // }

        onSubmit(contacts, remarks);
    }
    const inp: React.CSSProperties = {
        flex: 1, border: '0.5px solid #e2e8f0', borderRadius: 8,
        padding: '7px 10px', fontSize: 13, background: '#f8fafc',
        color: '#1e293b', outline: 'none', minWidth: 0,
    }

    return (
        <div style={{
            position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(0,0,0,0.5)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16
        }}
            onClick={onClose}>
            <div onClick={e => e.stopPropagation()} style={{
                background: '#fff', borderRadius: 16,
                padding: 20, width: 420, maxHeight: '90vh', overflowY: 'auto',
                boxShadow: '0 20px 60px rgba(0,0,0,0.2)', fontFamily: 'inherit'
            }}>

                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                    <div style={{
                        width: 34, height: 34, borderRadius: '50%', background: '#FEF3C7',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
                    }}>
                        <span style={{ fontSize: 16 }}>🚶</span>
                    </div>
                    <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 15, fontWeight: 500, color: '#0f172a' }}>Field Punch Out</div>
                        <div style={{ fontSize: 12, color: '#64748b' }}>Add everyone you met</div>
                    </div>
                    <button onClick={onClose} style={{
                        background: 'none', border: 'none', cursor: 'pointer',
                        color: '#94a3b8', display: 'flex', alignItems: 'center', padding: 4
                    }}>✕</button>
                </div>

                {/* Contacts */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 10 }}>
                    {contacts.map((c, i) => (
                        <div key={i} style={{
                            background: '#f8fafc', border: '0.5px solid #e2e8f0',
                            borderRadius: 8, padding: '10px 12px'
                        }}>

                            {/* Label row */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                                <div style={{
                                    width: 20, height: 20, borderRadius: '50%', background: '#dbeafe',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    fontSize: 10, fontWeight: 500, color: '#1d4ed8', flexShrink: 0
                                }}>{i + 1}</div>
                                <span style={{ fontSize: 12, color: '#64748b', fontWeight: 500 }}>Person {i + 1}</span>
                                {contacts.length > 1 && (
                                    <button onClick={() => removeContact(i)} style={{
                                        marginLeft: 'auto',
                                        background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444',
                                        display: 'flex', alignItems: 'center', padding: 0
                                    }}>✕</button>
                                )}
                            </div>

                            {/* Name + Contact */}
                            <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                                <input placeholder="Full name *" value={c.personName}
                                    onChange={e => updateContact(i, 'personName', e.target.value)} style={inp} />
                                <input placeholder="Contact *" value={c.contact}
                                    onChange={e => {
                                        const value = e.target.value.replace(/\D/g, ''); // only numbers
                                        if (value.length <= 10) {
                                            updateContact(i, 'contact', value);
                                        }
                                    }} style={inp} />
                            </div>
                            {c.contact && !/^[6-9]\d{9}$/.test(c.contact) && (
                                <div style={{ fontSize: 11, color: 'red', marginTop: 2 }}>
                                    Invalid mobile number
                                </div>
                            )}
                            {/* Status toggle */}
                            <div style={{ display: 'flex', gap: 6 }}>
                                {(['SUCCESS', 'FAIL'] as const).map(s => {
                                    const active = c.status === s
                                    const color = s === 'SUCCESS'
                                        ? { border: '#16a34a', bg: '#f0fdf4', text: '#15803d' }
                                        : { border: '#dc2626', bg: '#fef2f2', text: '#dc2626' }
                                    return (
                                        <button key={s} onClick={() => updateContact(i, 'status', s)}
                                            style={{
                                                flex: 1, padding: '6px 0', borderRadius: 8, fontSize: 12,
                                                fontWeight: 500, cursor: 'pointer', transition: 'all 0.15s',
                                                border: active ? `1.5px solid ${color.border}` : '0.5px solid #e2e8f0',
                                                background: active ? color.bg : '#fff',
                                                color: active ? color.text : '#94a3b8',
                                            }}>
                                            {s === 'SUCCESS' ? '✓ Success' : '✗ Failed'}
                                        </button>
                                    )
                                })}
                            </div>
                        </div>
                    ))}
                </div>

                {/* Add more */}
                <button onClick={addContact} style={{
                    width: '100%', padding: 8, marginBottom: 12,
                    border: '1px dashed #cbd5e1', borderRadius: 8, background: 'transparent',
                    color: '#64748b', fontSize: 13, cursor: 'pointer'
                }}>
                    + Add another person
                </button>

                {/* Remarks */}
                <div style={{ marginBottom: 16 }}>
                    <div style={{ fontSize: 12, color: '#64748b', fontWeight: 500, marginBottom: 4 }}>
                        Remarks (optional)
                    </div>
                    <textarea placeholder="Meeting notes, purpose, outcome..." value={remarks}
                        onChange={e => setRemarks(e.target.value)} rows={2}
                        style={{
                            width: '100%', border: '0.5px solid #e2e8f0', borderRadius: 8,
                            padding: '8px 10px', fontSize: 13, resize: 'none', background: '#f8fafc',
                            color: '#1e293b', outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit'
                        }} />
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                    <button onClick={onClose} style={{
                        padding: '8px 16px', border: '0.5px solid #e2e8f0',
                        borderRadius: 8, background: 'transparent', color: '#64748b', fontSize: 13, cursor: 'pointer'
                    }}>
                        Cancel
                    </button>
                    <button onClick={handleSubmit} style={{
                        padding: '8px 20px', border: 'none', borderRadius: 8,
                        background: '#2563eb', color: '#fff', fontSize: 13, fontWeight: 500, cursor: 'pointer'
                    }}>
                        Submit & Punch Out
                    </button>
                </div>
            </div>
        </div>
    )
}

// ─── Field Punch In Image Modal ─────────────────────────────────────
// ─── Punch In Image Modal ─────────────────────────────────────
const isFaceBlocked = (status: FaceCheckStatus) =>
    status === 'checking' || status === 'no_face' || status === 'too_small'

const renderFaceStatusBadge = (status: FaceCheckStatus, message: string) => {
    if (status === 'idle' || status === 'error') return null
    if (status === 'checking') {
        return (
            <div style={{ fontSize: 10.5, color: '#2563eb', fontWeight: 500, marginTop: 4, textAlign: 'center' }}>
                🔍 Checking face...
            </div>
        )
    }
    if (status === 'ok') {
        return (
            <div style={{ fontSize: 10.5, color: '#16a34a', fontWeight: 600, marginTop: 4, textAlign: 'center' }}>
                ✓ {message || 'Face verified'}
            </div>
        )
    }

    return (
        <div
            style={{
                fontSize: 10.5,
                color: '#dc2626',
                background: '#fef2f2',
                border: '1px solid #fecaca',
                borderRadius: 6,
                padding: '4px 6px',
                fontWeight: 600,
                marginTop: 4,
                textAlign: 'center',
                lineHeight: 1.3
            }}
        >
            ⚠ {message || 'Face not detected — please retake'}
        </div>
    )
}

const PunchInImageModal: React.FC<{
    punchType: 'HOME' | 'OFFICE' | 'FIELD'
    onClose: () => void
    onSubmit: (frontFile: File, backFile: File, agenda: string) => void
}> = ({ punchType, onClose, onSubmit }) => {
    const [frontPreview, setFrontPreview] = useState<string | null>(null)
    const [backPreview, setBackPreview] = useState<string | null>(null)
    const [frontFile, setFrontFile] = useState<File | null>(null)
    const [backFile, setBackFile] = useState<File | null>(null)
    const [agenda, setAgenda] = useState('')
    const [submitting, setSubmitting] = useState(false)
    const [isCompressingFront, setIsCompressingFront] = useState(false)
    const [isCompressingBack, setIsCompressingBack] = useState(false)
    const [frontFaceStatus, setFrontFaceStatus] = useState<FaceCheckStatus>('idle')
    const [frontFaceMessage, setFrontFaceMessage] = useState('')
    const frontInputRef = useRef<HTMLInputElement | null>(null)
    const backInputRef = useRef<HTMLInputElement | null>(null)

    const handleFileChange = async (
        e: React.ChangeEvent<HTMLInputElement>,
        which: 'front' | 'back'
    ) => {
        const file = e.target.files?.[0]
        e.target.value = ''
        if (!file) return

        if (!file.type.startsWith('image/')) {
            alert('Please select a valid image file')
            return
        }

        if (which === 'front') {
            setIsCompressingFront(true)
            setFrontFaceStatus('idle')
            setFrontFaceMessage('')
        } else {
            setIsCompressingBack(true)
        }

        try {
            const options = {
                maxSizeMB: 0.5,
                maxWidthOrHeight: 1080,
                useWebWorker: true,
            }
            const compressedFile = await imageCompression(file, options)

            if (which === 'front') {
                setFrontFile(compressedFile)
                setFrontPreview(URL.createObjectURL(compressedFile))
                setIsCompressingFront(false)
                setFrontFaceStatus('checking')
                const check = await detectFaceInImage(compressedFile)
                setFrontFaceStatus(check.status)
                setFrontFaceMessage(check.message)
                if (!check.ok) {
                    setFrontFile(null)
                }
            } else {
                setBackFile(compressedFile)
                setBackPreview(URL.createObjectURL(compressedFile))
            }
        } catch (error) {
            console.error('Error compressing image:', error)
            alert('Failed to process image. Please try again.')
        } finally {
            if (which === 'front') setIsCompressingFront(false)
            else setIsCompressingBack(false)
        }
    }

    const handleSubmit = async () => {
        if (frontFaceStatus === 'checking') {
            alert('⏳ Please wait, checking face...')
            return
        }
        if (frontFaceStatus === 'no_face' || frontFaceStatus === 'too_small') {
            alert(`⚠ ${frontFaceMessage || 'Face nahi dikh raha! Please selfie retake karein.'}`)
            return
        }
        if (!frontFile || !backFile) {
            alert('📷 Front and back photos are required.')
            return
        }
        if (!agenda.trim()) {
            alert('📝 Need to add Agenda.')
            return
        }
        setSubmitting(true)
        try {
            await onSubmit(frontFile, backFile, agenda)
        } finally {
            setSubmitting(false)
        }
    }

    const photoBox = (
        label: string,
        preview: string | null,
        inputRef: React.RefObject<HTMLInputElement>,
        which: 'front' | 'back',
        isCompressing: boolean
    ) => {
        const isFront = which === 'front'
        const hasFaceError = isFront && (frontFaceStatus === 'no_face' || frontFaceStatus === 'too_small')
        const hasFaceOk = isFront && frontFaceStatus === 'ok'
        const busy = isCompressing || (isFront && frontFaceStatus === 'checking')

        return (
            <div style={{ flex: 1 }}>
                <div style={{ fontSize: 12, color: '#64748b', fontWeight: 500, marginBottom: 6 }}>{label}</div>
                <div
                    onClick={() => !submitting && !busy && inputRef.current?.click()}
                    style={{
                        width: '100%', height: 140, borderRadius: 10,
                        border: hasFaceError
                            ? '2px solid #ef4444'
                            : hasFaceOk
                                ? '2px solid #22c55e'
                                : preview && !isCompressing ? 'none' : '1.5px dashed #cbd5e1',
                        background: preview && !isCompressing ? '#000' : '#f8fafc',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        cursor: (submitting || busy) ? 'not-allowed' : 'pointer', overflow: 'hidden',
                    }}
                >
                    {isCompressing ? (
                        <div style={{ textAlign: 'center', color: '#94a3b8' }}>
                            <div style={{ fontSize: 11 }}>Wait, Compressing...</div>
                        </div>
                    ) : preview ? (
                        <img src={preview} alt={label} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                        <div style={{ textAlign: 'center', color: '#94a3b8' }}>
                            <div style={{ fontSize: 22, marginBottom: 4 }}>📷</div>
                            <div style={{ fontSize: 11 }}>{isFront ? 'Tap for selfie' : 'Tap to capture'}</div>
                        </div>
                    )}
                </div>
                {isFront && preview && !isCompressing && renderFaceStatusBadge(frontFaceStatus, frontFaceMessage)}
                <input
                    ref={inputRef}
                    type="file"
                    accept="image/*"
                    capture={isFront ? 'user' : 'environment'}
                    onChange={(e) => handleFileChange(e, which)}
                    style={{ display: 'none' }}
                />
                {preview && !submitting && !busy && (
                    <button
                        onClick={() => inputRef.current?.click()}
                        style={{
                            width: '100%', padding: 6, marginTop: 6,
                            border: hasFaceError ? '1px solid #ef4444' : '1px dashed #cbd5e1',
                            borderRadius: 8,
                            background: hasFaceError ? '#fef2f2' : 'transparent',
                            color: hasFaceError ? '#dc2626' : '#64748b',
                            fontWeight: hasFaceError ? 600 : 400,
                            fontSize: 11, cursor: 'pointer'
                        }}
                    >
                        {hasFaceError ? '🔄 Retake Selfie' : '🔄 Retake'}
                    </button>
                )}
            </div>
        )
    }

    return (
        <div style={{
            position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(0,0,0,0.5)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16
        }} onClick={submitting ? undefined : onClose}>
            <div onClick={e => e.stopPropagation()} style={{
                background: '#fff', borderRadius: 16, padding: 20, width: 400,
                maxHeight: '90vh', overflowY: 'auto',
                boxShadow: '0 20px 60px rgba(0,0,0,0.2)', fontFamily: 'inherit'
            }}>
                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                    <div style={{
                        width: 34, height: 34, borderRadius: '50%', background: '#FEF3C7',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
                    }}>
                        <span style={{ fontSize: 16 }}>📸</span>
                    </div>
                    <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 15, fontWeight: 500, color: '#0f172a' }}>{punchType} Punch In</div>
                        <div style={{ fontSize: 12, color: '#64748b' }}>Front & back photo + agenda required</div>
                    </div>
                    <button
                        onClick={onClose}
                        disabled={submitting}
                        style={{
                            background: 'none', border: 'none',
                            cursor: submitting ? 'not-allowed' : 'pointer',
                            color: '#94a3b8', display: 'flex', alignItems: 'center', padding: 4
                        }}
                    >✕</button>
                </div>

                {/* Front + Back photo side by side */}
                <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
                    {photoBox('Front Photo', frontPreview, frontInputRef, 'front', isCompressingFront)}
                    {photoBox('Back Photo', backPreview, backInputRef, 'back', isCompressingBack)}
                </div>

                {/* Agenda */}
                <div style={{ marginBottom: 16 }}>
                    <div style={{ fontSize: 12, color: '#64748b', fontWeight: 500, marginBottom: 4 }}>
                        Agenda *
                    </div>
                    <textarea
                        placeholder="Purpose of this visit / meeting..."
                        value={agenda}
                        onChange={e => setAgenda(e.target.value)}
                        rows={2}
                        disabled={submitting}
                        style={{
                            width: '100%', border: '0.5px solid #e2e8f0', borderRadius: 8,
                            padding: '8px 10px', fontSize: 13, resize: 'none', background: '#f8fafc',
                            color: '#1e293b', outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit'
                        }}
                    />
                </div>


                {/* Actions */}
                <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                    <button
                        onClick={onClose}
                        disabled={submitting}
                        style={{
                            padding: '8px 16px', border: '0.5px solid #e2e8f0',
                            borderRadius: 8, background: 'transparent', color: '#64748b', fontSize: 13,
                            cursor: submitting ? 'not-allowed' : 'pointer'
                        }}
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleSubmit}
                        disabled={submitting || !frontFile || !backFile || isFaceBlocked(frontFaceStatus)}
                        style={{
                            padding: '8px 20px', border: 'none', borderRadius: 8,
                            background: submitting ? '#1d4ed8' : (!frontFile || !backFile || isFaceBlocked(frontFaceStatus) ? '#cbd5e1' : '#2563eb'),
                            cursor: submitting || !frontFile || !backFile || isFaceBlocked(frontFaceStatus) ? 'not-allowed' : 'pointer',
                            color: '#fff', fontSize: 13, fontWeight: 500,
                            position: 'relative', overflow: 'hidden',
                            display: 'flex', alignItems: 'center', justifyContent: 'center'
                        }}
                    >
                        {submitting && (
                            <>
                                <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '4px', backgroundColor: 'rgba(255,255,255,0.2)', overflow: 'hidden' }}>
                                    <div style={{
                                        height: '100%', backgroundColor: '#facc15',
                                        animation: 'smoothProgress 3s cubic-bezier(0.1, 0.8, 0.2, 1) forwards',
                                    }} />
                                </div>
                                <style>
                                    {`@keyframes smoothProgress {
                                        0% { width: 0%; }
                                        20% { width: 40%; }
                                        100% { width: 95%; }
                                    }`}
                                </style>
                            </>
                        )}
                        {submitting ? 'Punching In...' : 'Punch In'}
                    </button>
                </div>
            </div>
        </div>
    )
}



// ─── Field Type Switch Image Modal (front + back photo + agenda) ─────────────
const SwitchTypeImageModal: React.FC<{
    targetType: 'HOME' | 'OFFICE' | 'FIELD' | null
    onClose: () => void
    onSubmit: (frontFile: File, backFile: File, agenda: string) => void
}> = ({ targetType, onClose, onSubmit }) => {
    const [frontPreview, setFrontPreview] = useState<string | null>(null)
    const [backPreview, setBackPreview] = useState<string | null>(null)
    const [frontFile, setFrontFile] = useState<File | null>(null)
    const [backFile, setBackFile] = useState<File | null>(null)
    const [agenda, setAgenda] = useState('')
    const [submitting, setSubmitting] = useState(false)
    const [isCompressingFront, setIsCompressingFront] = useState(false)
    const [isCompressingBack, setIsCompressingBack] = useState(false)
    const [frontFaceStatus, setFrontFaceStatus] = useState<FaceCheckStatus>('idle')
    const [frontFaceMessage, setFrontFaceMessage] = useState('')
    const frontInputRef = useRef<HTMLInputElement | null>(null)
    const backInputRef = useRef<HTMLInputElement | null>(null)

    const handleFileChange = async (
        e: React.ChangeEvent<HTMLInputElement>,
        which: 'front' | 'back'
    ) => {
        const file = e.target.files?.[0]
        e.target.value = ''
        if (!file) return

        if (!file.type.startsWith('image/')) {
            alert('Please select a valid image file')
            return
        }

        if (which === 'front') {
            setIsCompressingFront(true)
            setFrontFaceStatus('idle')
            setFrontFaceMessage('')
        } else {
            setIsCompressingBack(true)
        }

        try {
            const options = {
                maxSizeMB: 0.5,
                maxWidthOrHeight: 1080,
                useWebWorker: true,
            }
            const compressedFile = await imageCompression(file, options)

            if (which === 'front') {
                setFrontFile(compressedFile)
                setFrontPreview(URL.createObjectURL(compressedFile))
                setIsCompressingFront(false)
                setFrontFaceStatus('checking')
                const check = await detectFaceInImage(compressedFile)
                setFrontFaceStatus(check.status)
                setFrontFaceMessage(check.message)
                if (!check.ok) {
                    setFrontFile(null)
                }
            } else {
                setBackFile(compressedFile)
                setBackPreview(URL.createObjectURL(compressedFile))
            }
        } catch (error) {
            console.error('Error compressing image:', error)
            alert('Failed to process image. Please try again.')
        } finally {
            if (which === 'front') setIsCompressingFront(false)
            else setIsCompressingBack(false)
        }
    }

    const handleSubmit = async () => {
        if (frontFaceStatus === 'checking') {
            alert('⏳ Please wait, checking face...')
            return
        }
        if (frontFaceStatus === 'no_face' || frontFaceStatus === 'too_small') {
            alert(`⚠ ${frontFaceMessage || 'Face nahi dikh raha! Please selfie retake karein.'}`)
            return
        }
        if (!frontFile || !backFile) {
            alert('📷 Front and back photos are required.')
            return
        }
        if (targetType === 'FIELD' && !agenda.trim()) {
            alert('📝 Need to add Agenda.')
            return
        }
        setSubmitting(true)
        try {
            await onSubmit(frontFile, backFile, agenda)
        } finally {
            setSubmitting(false)
        }
    }

    const photoBox = (
        label: string,
        preview: string | null,
        inputRef: React.RefObject<HTMLInputElement>,
        which: 'front' | 'back',
        isCompressing: boolean
    ) => {
        const isFront = which === 'front'
        const hasFaceError = isFront && (frontFaceStatus === 'no_face' || frontFaceStatus === 'too_small')
        const hasFaceOk = isFront && frontFaceStatus === 'ok'
        const busy = isCompressing || (isFront && frontFaceStatus === 'checking')

        return (
            <div style={{ flex: 1 }}>
                <div style={{ fontSize: 12, color: '#64748b', fontWeight: 500, marginBottom: 6 }}>{label}</div>
                <div
                    onClick={() => !submitting && !busy && inputRef.current?.click()}
                    style={{
                        width: '100%', height: 140, borderRadius: 10,
                        border: hasFaceError
                            ? '2px solid #ef4444'
                            : hasFaceOk
                                ? '2px solid #22c55e'
                                : preview && !isCompressing ? 'none' : '1.5px dashed #cbd5e1',
                        background: preview && !isCompressing ? '#000' : '#f8fafc',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        cursor: (submitting || busy) ? 'not-allowed' : 'pointer', overflow: 'hidden',
                    }}
                >
                    {isCompressing ? (
                        <div style={{ textAlign: 'center', color: '#94a3b8' }}>
                            <div style={{ fontSize: 11 }}>Wait, Compressing...</div>
                        </div>
                    ) : preview ? (
                        <img src={preview} alt={label} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                        <div style={{ textAlign: 'center', color: '#94a3b8' }}>
                            <div style={{ fontSize: 22, marginBottom: 4 }}>📷</div>
                            <div style={{ fontSize: 11 }}>{isFront ? 'Tap for selfie' : 'Tap to capture'}</div>
                        </div>
                    )}
                </div>
                {isFront && preview && !isCompressing && renderFaceStatusBadge(frontFaceStatus, frontFaceMessage)}
                <input
                    ref={inputRef}
                    type="file"
                    accept="image/*"
                    capture={isFront ? 'user' : 'environment'}
                    onChange={(e) => handleFileChange(e, which)}
                    style={{ display: 'none' }}
                />
                {preview && !submitting && !busy && (
                    <button
                        onClick={() => inputRef.current?.click()}
                        style={{
                            width: '100%', padding: 6, marginTop: 6,
                            border: hasFaceError ? '1px solid #ef4444' : '1px dashed #cbd5e1',
                            borderRadius: 8,
                            background: hasFaceError ? '#fef2f2' : 'transparent',
                            color: hasFaceError ? '#dc2626' : '#64748b',
                            fontWeight: hasFaceError ? 600 : 400,
                            fontSize: 11, cursor: 'pointer'
                        }}
                    >
                        {hasFaceError ? '🔄 Retake Selfie' : '🔄 Retake'}
                    </button>
                )}
            </div>
        )
    }

    return (
        <div style={{
            position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(0,0,0,0.5)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16
        }} onClick={submitting ? undefined : onClose}>
            <div onClick={e => e.stopPropagation()} style={{
                background: '#fff', borderRadius: 16, padding: 20, width: 400,
                maxHeight: '90vh', overflowY: 'auto', position: 'relative', overflowX: 'hidden',
                boxShadow: '0 20px 60px rgba(0,0,0,0.2)', fontFamily: 'inherit'
            }}>
                {submitting && (
                    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '4px', backgroundColor: '#e0f2fe', overflow: 'hidden' }}>
                        <div style={{
                            height: '100%', backgroundColor: '#2563eb', width: '50%',
                            animation: 'indeterminate 1.5s infinite linear', transformOrigin: '0% 50%',
                        }} />
                    </div>
                )}
                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                    <div style={{
                        width: 34, height: 34, borderRadius: '50%', background: '#E0F2FE',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
                    }}>
                        <span style={{ fontSize: 16 }}>🔄</span>
                    </div>
                    <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 15, fontWeight: 500, color: '#0f172a' }}>
                            Switch to {targetType || 'FIELD'}
                        </div>
                        <div style={{ fontSize: 12, color: '#64748b' }}>
                            Front & back photo {targetType === 'FIELD' ? '+ agenda ' : ''}required
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        disabled={submitting}
                        style={{
                            background: 'none', border: 'none',
                            cursor: submitting ? 'not-allowed' : 'pointer',
                            color: '#94a3b8', display: 'flex', alignItems: 'center', padding: 4
                        }}
                    >✕</button>
                </div>

                {/* Front + Back photo side by side */}
                <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
                    {photoBox('Front Photo', frontPreview, frontInputRef, 'front', isCompressingFront)}
                    {photoBox('Back Photo', backPreview, backInputRef, 'back', isCompressingBack)}
                </div>

                {/* Agenda */}
                {targetType === 'FIELD' && (
                    <div style={{ marginBottom: 16 }}>
                        <div style={{ fontSize: 12, color: '#64748b', fontWeight: 500, marginBottom: 4 }}>
                            Agenda *
                        </div>
                        <textarea
                            placeholder="Purpose of this visit / meeting..."
                            value={agenda}
                            onChange={e => setAgenda(e.target.value)}
                            rows={2}
                            disabled={submitting}
                            style={{
                                width: '100%', border: '0.5px solid #e2e8f0', borderRadius: 8,
                                padding: '8px 10px', fontSize: 13, resize: 'none', background: '#f8fafc',
                                color: '#1e293b', outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit'
                            }}
                        />
                    </div>
                )}

                {/* Actions */}
                <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                    <button
                        onClick={onClose}
                        disabled={submitting}
                        style={{
                            padding: '8px 16px', border: '0.5px solid #e2e8f0',
                            borderRadius: 8, background: 'transparent', color: '#64748b', fontSize: 13,
                            cursor: submitting ? 'not-allowed' : 'pointer'
                        }}
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleSubmit}
                        disabled={submitting || !frontFile || !backFile || isFaceBlocked(frontFaceStatus)}
                        style={{
                            padding: '8px 20px', border: 'none', borderRadius: 8,
                            background: submitting ? '#0369a1' : (!frontFile || !backFile || isFaceBlocked(frontFaceStatus) ? '#cbd5e1' : '#0284c7'),
                            cursor: submitting || !frontFile || !backFile || isFaceBlocked(frontFaceStatus) ? 'not-allowed' : 'pointer',
                            color: '#fff', fontSize: 13, fontWeight: 500,
                            position: 'relative', overflow: 'hidden',
                            display: 'flex', alignItems: 'center', justifyContent: 'center'
                        }}
                    >
                        {submitting && (
                            <>
                                <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '4px', backgroundColor: 'rgba(255,255,255,0.2)', overflow: 'hidden' }}>
                                    <div style={{
                                        height: '100%', backgroundColor: '#facc15',
                                        animation: 'smoothProgress 3s cubic-bezier(0.1, 0.8, 0.2, 1) forwards',
                                    }} />
                                </div>
                                <style>
                                    {`@keyframes smoothProgress {
                                        0% { width: 0%; }
                                        20% { width: 40%; }
                                        100% { width: 95%; }
                                    }`}
                                </style>
                            </>
                        )}
                        {submitting ? 'Switching...' : `Switch to ${targetType || 'FIELD'}`}
                    </button>
                </div>
            </div>
        </div>
    )
}

// ─── Field Meeting Log Modal (add meeting WITHOUT switching, front+back photo mandatory) ─
const FieldLogModal: React.FC<{
    onClose: () => void
    onSubmit: (personName: string, contact: string, agenda: string, remarks: string, frontFile: File, backFile: File) => void
}> = ({ onClose, onSubmit }) => {
    const [personName, setPersonName] = useState('')
    const [contact, setContact] = useState('')
    const [agenda, setAgenda] = useState('')
    const [remarks, setRemarks] = useState('')
    const [frontPreview, setFrontPreview] = useState<string | null>(null)
    const [backPreview, setBackPreview] = useState<string | null>(null)
    const [frontFile, setFrontFile] = useState<File | null>(null)
    const [backFile, setBackFile] = useState<File | null>(null)
    const [submitting, setSubmitting] = useState(false)
    const [isCompressingFront, setIsCompressingFront] = useState(false)
    const [isCompressingBack, setIsCompressingBack] = useState(false)
    const [frontFaceStatus, setFrontFaceStatus] = useState<FaceCheckStatus>('idle')
    const [frontFaceMessage, setFrontFaceMessage] = useState('')
    const frontInputRef = useRef<HTMLInputElement | null>(null)
    const backInputRef = useRef<HTMLInputElement | null>(null)

    const handleFileChange = async (
        e: React.ChangeEvent<HTMLInputElement>,
        which: 'front' | 'back'
    ) => {
        const f = e.target.files?.[0]
        e.target.value = ''
        if (!f) return
        if (!f.type.startsWith('image/')) {
            alert('Please select a valid image file')
            return
        }

        // Instantly show preview
        if (which === 'front') {
            setFrontPreview(URL.createObjectURL(f))
            setIsCompressingFront(true)
            setFrontFaceStatus('idle')
            setFrontFaceMessage('')
        } else {
            setBackPreview(URL.createObjectURL(f))
            setIsCompressingBack(true)
        }

        try {
            const options = {
                maxSizeMB: 0.5,
                maxWidthOrHeight: 1080,
                useWebWorker: true,
            }
            const compressedFile = await imageCompression(f, options)

            if (which === 'front') {
                setFrontFile(compressedFile)
                setIsCompressingFront(false)
                setFrontFaceStatus('checking')
                const check = await detectFaceInImage(compressedFile)
                setFrontFaceStatus(check.status)
                setFrontFaceMessage(check.message)
                if (!check.ok) {
                    setFrontFile(null)
                }
            } else {
                setBackFile(compressedFile)
            }
        } catch (error) {
            console.error('Error compressing image:', error)
            alert('Failed to process image. Please try again.')
        } finally {
            if (which === 'front') setIsCompressingFront(false)
            else setIsCompressingBack(false)
        }
    }

    const handleSubmit = async () => {
        if (!personName.trim()) {
            alert('👤 Person ka naam likhna zaroori hai.')
            return
        }
        if (contact && !/^[6-9]\d{9}$/.test(contact)) {
            alert('📱 Valid 10-digit mobile number daalo (ya khaali chhod do).')
            return
        }
        if (!agenda.trim()) {
            alert('📝 Agenda likhna zaroori hai.')
            return
        }
        if (frontFaceStatus === 'checking') {
            alert('⏳ Please wait, checking face...')
            return
        }
        if (frontFaceStatus === 'no_face' || frontFaceStatus === 'too_small') {
            alert(`⚠ ${frontFaceMessage || 'Face nahi dikh raha! Please selfie retake karein.'}`)
            return
        }
        if (!frontFile || !backFile) {
            alert('📷 Front aur back dono photo mandatory hain.')
            return
        }
        setSubmitting(true)
        try {
            await onSubmit(personName, contact, agenda, remarks, frontFile, backFile)
        } finally {
            setSubmitting(false)
        }
    }

    const inp: React.CSSProperties = {
        width: '100%', border: '0.5px solid #e2e8f0', borderRadius: 8,
        padding: '8px 10px', fontSize: 13, background: '#f8fafc',
        color: '#1e293b', outline: 'none', boxSizing: 'border-box',
    }

    const photoBox = (
        label: string,
        preview: string | null,
        inputRef: React.RefObject<HTMLInputElement>,
        which: 'front' | 'back',
        isCompressing: boolean
    ) => {
        const isFront = which === 'front'
        const hasFaceError = isFront && (frontFaceStatus === 'no_face' || frontFaceStatus === 'too_small')
        const hasFaceOk = isFront && frontFaceStatus === 'ok'
        const busy = isCompressing || (isFront && frontFaceStatus === 'checking')

        return (
            <div style={{ flex: 1 }}>
                <div style={{ fontSize: 12, color: '#64748b', fontWeight: 500, marginBottom: 6 }}>{label} *</div>
                <div
                    onClick={() => !submitting && !busy && inputRef.current?.click()}
                    style={{
                        width: '100%', height: 130, borderRadius: 10,
                        border: hasFaceError
                            ? '2px solid #ef4444'
                            : hasFaceOk
                                ? '2px solid #22c55e'
                                : preview ? 'none' : '1.5px dashed #cbd5e1',
                        background: preview ? '#000' : '#f8fafc',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        cursor: submitting || busy ? 'not-allowed' : 'pointer', overflow: 'hidden',
                    }}
                >
                    {isCompressing ? (
                        <div style={{ textAlign: 'center', color: '#94a3b8' }}>
                            <div style={{ fontSize: 11 }}>Wait, Compressing...</div>
                        </div>
                    ) : preview ? (
                        <img src={preview} alt={label} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                        <div style={{ textAlign: 'center', color: '#94a3b8' }}>
                            <div style={{ fontSize: 20, marginBottom: 4 }}>📷</div>
                            <div style={{ fontSize: 11 }}>{isFront ? 'Tap for selfie' : 'Tap to capture'}</div>
                        </div>
                    )}
                </div>
                {isFront && preview && !isCompressing && renderFaceStatusBadge(frontFaceStatus, frontFaceMessage)}
                <input
                    ref={inputRef}
                    type="file"
                    accept="image/*"
                    capture={isFront ? 'user' : 'environment'}
                    onChange={(e) => handleFileChange(e, which)}
                    style={{ display: 'none' }}
                />
                {preview && !submitting && !busy && (
                    <button
                        onClick={() => inputRef.current?.click()}
                        style={{
                            width: '100%', padding: 6, marginTop: 6,
                            border: hasFaceError ? '1px solid #ef4444' : '1px dashed #cbd5e1',
                            borderRadius: 8,
                            background: hasFaceError ? '#fef2f2' : 'transparent',
                            color: hasFaceError ? '#dc2626' : '#64748b',
                            fontWeight: hasFaceError ? 600 : 400,
                            fontSize: 11, cursor: 'pointer'
                        }}
                    >
                        {hasFaceError ? '🔄 Retake Selfie' : '🔄 Retake'}
                    </button>
                )}
            </div>
        )
    }

    return (
        <div style={{
            position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(0,0,0,0.5)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16
        }} onClick={submitting ? undefined : onClose}>
            <div onClick={e => e.stopPropagation()} style={{
                background: '#fff', borderRadius: 16, padding: 20, width: 400,
                maxHeight: '90vh', overflowY: 'auto', position: 'relative', overflowX: 'hidden',
                boxShadow: '0 20px 60px rgba(0,0,0,0.2)', fontFamily: 'inherit'
            }}>
                {submitting && (
                    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '4px', backgroundColor: '#e0f2fe', overflow: 'hidden' }}>
                        <div style={{
                            height: '100%', backgroundColor: '#2563eb', width: '50%',
                            animation: 'indeterminate 1.5s infinite linear', transformOrigin: '0% 50%',
                        }} />
                    </div>
                )}
                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                    <div style={{
                        width: 34, height: 34, borderRadius: '50%', background: '#DCFCE7',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
                    }}>
                        <span style={{ fontSize: 16 }}>🤝</span>
                    </div>
                    <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 15, fontWeight: 500, color: '#0f172a' }}>Add Field Meeting</div>
                        <div style={{ fontSize: 12, color: '#64748b' }}>Log a meeting without punching out</div>
                    </div>
                    <button
                        onClick={onClose}
                        disabled={submitting}
                        style={{
                            background: 'none', border: 'none',
                            cursor: submitting ? 'not-allowed' : 'pointer',
                            color: '#94a3b8', display: 'flex', alignItems: 'center', padding: 4
                        }}
                    >✕</button>
                </div>

                {/* Name + Contact */}
                <div style={{ marginBottom: 10 }}>
                    <input placeholder="Person's name *" value={personName}
                        onChange={e => setPersonName(e.target.value)} style={inp} disabled={submitting} />
                </div>
                <div style={{ marginBottom: 10 }}>
                    <input placeholder="Contact number (optional)" value={contact}
                        onChange={e => {
                            const value = e.target.value.replace(/\D/g, '')
                            if (value.length <= 10) setContact(value)
                        }} style={inp} disabled={submitting} />
                </div>

                {/* Agenda */}
                <div style={{ marginBottom: 10 }}>
                    <textarea placeholder="Agenda / purpose of this meeting *" value={agenda}
                        onChange={e => setAgenda(e.target.value)} rows={2}
                        style={{ ...inp, resize: 'none', fontFamily: 'inherit' }} disabled={submitting} />
                </div>

                {/* Remarks */}
                <div style={{ marginBottom: 14 }}>
                    <textarea placeholder="Remarks (optional)" value={remarks}
                        onChange={e => setRemarks(e.target.value)} rows={2}
                        style={{ ...inp, resize: 'none', fontFamily: 'inherit' }} disabled={submitting} />
                </div>

                {/* Front + Back photo side by side */}
                <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
                    {photoBox('Front Photo', frontPreview, frontInputRef, 'front', isCompressingFront)}
                    {photoBox('Back Photo', backPreview, backInputRef, 'back', isCompressingBack)}
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                    <button onClick={onClose} disabled={submitting} style={{
                        padding: '8px 16px', border: '0.5px solid #e2e8f0', borderRadius: 8,
                        background: 'transparent', color: '#64748b', fontSize: 13,
                        cursor: submitting ? 'not-allowed' : 'pointer'
                    }}>
                        Cancel
                    </button>
                    <button onClick={handleSubmit} disabled={submitting || !frontFile || !backFile || isFaceBlocked(frontFaceStatus)} style={{
                        padding: '8px 20px', border: 'none', borderRadius: 8,
                        background: submitting ? '#15803d' : (!frontFile || !backFile || isFaceBlocked(frontFaceStatus) ? '#cbd5e1' : '#16a34a'),
                        cursor: submitting || !frontFile || !backFile || isFaceBlocked(frontFaceStatus) ? 'not-allowed' : 'pointer',
                        color: '#fff', fontSize: 13, fontWeight: 500,
                        position: 'relative', overflow: 'hidden',
                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}>
                        {submitting && (
                            <>
                                <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '4px', backgroundColor: 'rgba(255,255,255,0.2)', overflow: 'hidden' }}>
                                    <div style={{
                                        height: '100%', backgroundColor: '#facc15',
                                        animation: 'smoothProgress 3s cubic-bezier(0.1, 0.8, 0.2, 1) forwards',
                                    }} />
                                </div>
                                <style>
                                    {`@keyframes smoothProgress {
                                        0% { width: 0%; }
                                        20% { width: 40%; }
                                        100% { width: 95%; }
                                    }`}
                                </style>
                            </>
                        )}
                        {submitting ? 'Saving...' : 'Save Meeting'}
                    </button>
                </div>
            </div>
        </div>
    )
}
const PunchInOut: React.FC<PunchInOutProps & { isMinimalView?: boolean }> = ({
    selectedDate,
    selectedEmployeeId,
    disablePunch,
    isMinimalView = false
}) => {
    const user = typeof window !== 'undefined' ? localStorage?.getItem('user') : null
    const { company_id } = user ? JSON.parse(user) : {}
    const dispatch = useDispatch()
    const intervalRef = useRef<NodeJS.Timeout | null>(null)

    const [punchState, setPunchState] = useState({
        isPunchIn: false,
        startTime: '',
        endTime: '',
        totalTime: '00h 00m 00s',
        isPunchOutDisabled: false,
        isPunchInDisabled: false
    })

    const { navigateToProfile } = useRouterWithMount()
    const [timer, setTimer] = useState('00h 00m 00s')
    const [currentPunchIndex, setCurrentPunchIndex] = useState(0)
    const [currentDateTime, setCurrentDateTime] = useState(new Date())
    const [isLargeScreen, setIsLargeScreen] = useState(false)
    const [startTimestamp, setStartTimestamp] = useState<number | null>(null)
    const [currentTime, setCurrentTime] = useState(new Date())
    const [logoUrl, setLogoUrl] = useState('/images/logos/fintech.png');
    const [isSmallScreen, setIsSmallScreen] = useState(false)
    const [showHoursModal, setShowHoursModal] = useState(false)
    const [openProfileSnackbar, setOpenProfileSnackbar] = useState(true)
    const [lightboxSrc, setLightboxSrc] = useState<string | null>(null)   // 👈 full-view photo lightbox
    const [switching, setSwitching] = useState(false)   // 👈 NEW: type-switch in-flight flag
    // 👈 NEW: type-switch in-flight flag
    const [showSwitchImageModal, setShowSwitchImageModal] = useState(false)   // 👈 NEW: FIELD switch photo modal
    const [pendingSwitchType, setPendingSwitchType] = useState<'HOME' | 'OFFICE' | 'FIELD' | null>(null)   // 👈 NEW
    const [showFieldLogModal, setShowFieldLogModal] = useState(false)   // 👈 NEW: field meeting log modal (no switch needed)
    const [offlineError, setOfflineError] = useState<string | null>(null) // 👈 NEW: Offline error state
    const employee = JSON.parse(localStorage.getItem('user') || '{}')
    const employeeId = selectedEmployeeId || employee?.id;
    const userRole = employee?.role
    const allowedPunchEditIds = [
        '66bca6192f1270380b77aac5',
        '69f05869f9659e84d84aaacb',
    ]
    // const isAdminUser = String(userRole) === '1' || Number(userRole) === 1
    // const canEditPunchTimes = isAdminUser || allowedPunchEditIds.includes(String(employee?.id))
    const canEditPunchTimes = allowedPunchEditIds.includes(String(employee?.id))

    const userDesg = employee?.designation
    const totalWorkingHours = useSelector((state: RootState) => state.punches.totalWorkingHours)
    const punch = useSelector((state: RootState) => state.punches.punches)
    const loading = useSelector((state: RootState) => state.punches.loading)
    const error = useSelector((state: RootState) => state.punches.error)
    const [userData, setUserData] = useState(null)
    const [isMobileDevice, setIsMobileDevice] = useState(false);

    const [punchType, setPunchType] = useState<'HOME' | 'OFFICE' | 'FIELD'>(() => {
        if (typeof window !== 'undefined') {
            return (localStorage.getItem('punchType') as 'HOME' | 'OFFICE' | 'FIELD') || 'OFFICE';
        }
        return 'OFFICE';
    });

    useEffect(() => {
        localStorage.setItem('punchType', punchType);
    }, [punchType]); const [showFieldModal, setShowFieldModal] = useState(false);
    const [showPunchInImageModal, setShowPunchInImageModal] = useState(false);
    const { settings } = useSettings()
    const router = useRouter()
    // const isWhitelistedUser = WHITELIST_EMPLOYEE_IDS.includes(employeeId);

    const detectMobileDevice = () => {
        if (typeof navigator === "undefined" || typeof window === "undefined") return false;
        const ua = navigator.userAgent.toLowerCase();
        const isMobileUA = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini|mobile/i.test(ua);
        const isTablet = /ipad|tablet|playbook|silk/i.test(ua) || (ua.includes('android') && !ua.includes('mobile'));
        const isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || (navigator.msMaxTouchPoints > 0);
        const isMobilePlatform = /android|iphone|ipad|ipod|windows phone/i.test(navigator.platform || '');
        const isAppleDevice = /apple/i.test(navigator.vendor || '');
        const isIOSDevice = isAppleDevice && isTouchDevice;
        const screenWidth = window.screen.width;
        const screenHeight = window.screen.height;
        const smallPhysicalScreen = Math.min(screenWidth, screenHeight) <= 768;
        const lowMemoryDevice = (navigator as any).deviceMemory ? (navigator as any).deviceMemory <= 4 : false;
        const connection = (navigator as any).connection || (navigator as any).mozConnection || (navigator as any).webkitConnection;
        const isMobileConnection = connection?.type ? /cellular|wimax/i.test(connection.type) : false;
        if (isTouchDevice && smallPhysicalScreen) return true;
        if (isIOSDevice) return true;
        if (isMobileUA || isTablet) return true;
        if (isMobilePlatform) return true;
        if (isTouchDevice && (lowMemoryDevice || isMobileConnection)) return true;
        return false;
    };

    useEffect(() => {
        const checkDevice = () => {
            const isMobile = detectMobileDevice();
            setIsMobileDevice(isMobile);
        };
        checkDevice();
        window.addEventListener('resize', checkDevice);
        return () => window.removeEventListener('resize', checkDevice);
    }, [employeeId]);

    useEffect(() => {
        const user = JSON.parse(localStorage.getItem('user') || '{}')
        const fetchUserData = async () => {
            try {
                const response = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/employees/get/${user.id}`)
                const data = await response.json()
                setUserData(data)
            } catch (error) {
                console.error('Error fetching user data:', error)
            }
        }
        if (user.id) fetchUserData()
    }, [])

    const currentDate = new Date().toISOString().split('T')[0]
    const isCurrentDate = selectedDate === currentDate

    useEffect(() => {
        const handleResize = () => {
            setIsLargeScreen(window.innerWidth >= 1024)
            setIsSmallScreen(window.innerWidth < 640)
        }
        handleResize()
        window.addEventListener('resize', handleResize)
        return () => window.removeEventListener('resize', handleResize)
    }, [])

    useEffect(() => {
        const timerInterval = setInterval(() => setCurrentDateTime(new Date()), 1000)
        return () => clearInterval(timerInterval)
    }, [])

    useEffect(() => {
        const getConfiguration = async () => {
            try {
                const config = await fetchConfiguration();
                if (config.image) setLogoUrl(config.image);
            } catch (error) {
                console.error('Error fetching configuration:', error);
            }
        };
        getConfiguration();
    }, []);

    useEffect(() => {
        if (employeeId && selectedDate) {
            dispatch(fetchPunchByEmployeeAndDate({ employeeId, date: selectedDate }))
                .unwrap()
                .then(punchData => {
                    if (punchData.length > 0) {
                        const latestPunch = punchData[punchData.length - 1]

                        stopPunchTimer()
                        if (!latestPunch.punchOut) {
                            const punchInTimestamp = parsePunchInTimestamp(selectedDate, latestPunch.punchIn)
                            setPunchState({ ...punchState, isPunchIn: true, startTime: latestPunch.punchIn, isPunchInDisabled: true, isPunchOutDisabled: false })
                            setStartTimestamp(punchInTimestamp)

                            if (latestPunch.type && ['HOME', 'OFFICE', 'FIELD'].includes(latestPunch.type)) {
                                setPunchType(latestPunch.type)
                            }
                            if (!selectedEmployeeId || isCurrentDate) {
                                startPunchInTimer(punchInTimestamp)
                            } else {
                                const savedTotal = (latestPunch.totalTime && latestPunch.totalTime !== '00h 00m 00s')
                                    ? latestPunch.totalTime
                                    : calculateDuration(latestPunch.punchIn, latestPunch.punchOut || '');
                                setTimer(savedTotal || '00h 00m 00s')
                            }
                        } else {
                            const savedTotal = (latestPunch.totalTime && latestPunch.totalTime !== '00h 00m 00s')
                                ? latestPunch.totalTime
                                : calculateDuration(latestPunch.punchIn, latestPunch.punchOut);
                            setPunchState({
                                ...punchState,
                                isPunchIn: false,
                                startTime: latestPunch.punchIn,
                                endTime: latestPunch.punchOut,
                                totalTime: savedTotal,
                                isPunchInDisabled: false,
                                isPunchOutDisabled: true
                            })
                            setTimer(savedTotal)
                        }
                    } else {
                        setPunchState({ isPunchIn: false, startTime: '', endTime: '', totalTime: '00h 00m 00s', isPunchInDisabled: false, isPunchOutDisabled: true })
                        setTimer('00h 00m 00s')
                        setStartTimestamp(null)
                    }
                })
            dispatch(fetchTotalWorkingHours({ employeeId, date: selectedDate }))
        }
    }, [dispatch, employeeId, selectedDate, isCurrentDate])

    useEffect(() => {
        const handlePunchUpdated = (data: any) => {
            if (data.employeeId === employeeId) {
                if (employeeId && selectedDate) {
                    dispatch(fetchPunchByEmployeeAndDate({ employeeId, date: selectedDate }))
                        .unwrap()
                        .then(punchData => {
                            if (punchData.length > 0) {
                                const latestPunch = punchData[punchData.length - 1];
                                stopPunchTimer();
                                if (!latestPunch.punchOut) {
                                    const punchInTimestamp = parsePunchInTimestamp(selectedDate, latestPunch.punchIn);
                                    setPunchState(prev => ({ ...prev, isPunchIn: true, startTime: latestPunch.punchIn, isPunchInDisabled: true, isPunchOutDisabled: false }));
                                    setStartTimestamp(punchInTimestamp);
                                    startPunchInTimer(punchInTimestamp);
                                } else {
                                    const savedTotal = (latestPunch.totalTime && latestPunch.totalTime !== '00h 00m 00s')
                                        ? latestPunch.totalTime
                                        : calculateDuration(latestPunch.punchIn, latestPunch.punchOut);
                                    setPunchState(prev => ({
                                        ...prev,
                                        isPunchIn: false,
                                        startTime: latestPunch.punchIn,
                                        endTime: latestPunch.punchOut,
                                        totalTime: savedTotal,
                                        isPunchInDisabled: false,
                                        isPunchOutDisabled: true
                                    }));
                                    setTimer(savedTotal);
                                }
                            }
                        });
                    dispatch(fetchTotalWorkingHours({ employeeId, date: selectedDate }));
                }
            }
        };

        socket.on('punch_updated', handlePunchUpdated);

        return () => {
            socket.off('punch_updated', handlePunchUpdated);
        };
    }, [employeeId, selectedDate, dispatch]);

    useEffect(() => {
        return () => {
            if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null }
        }
    }, [employeeId])

    const startPunchInTimer = (timestamp: number) => {
        if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
        }
        const update = () => {
            const diff = Math.max(Date.now() - timestamp, 0);
            const totalSeconds = Math.floor(diff / 1000);
            const hours = Math.floor(totalSeconds / 3600);
            const minutes = Math.floor((totalSeconds % 3600) / 60);
            const seconds = totalSeconds % 60;
            setTimer(`${hours.toString().padStart(2, '0')}h ${minutes.toString().padStart(2, '0')}m ${seconds.toString().padStart(2, '0')}s`);
        };
        update();
        intervalRef.current = setInterval(update, 1000);
    }

    const stopPunchTimer = () => {
        if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null }
    }

    // ── Actual punch-in API call (shared by normal + field-with-image flow) ──
    const doPunchIn = async (frontFile?: File, backFile?: File, agenda?: string) => {
        if (!navigator.onLine) {
            setOfflineError('No Internet Connection. Please check your network and try again.')
            return
        }
        const now = new Date()
        const startTime = now.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })

        setPunchState({ ...punchState, isPunchIn: true, startTime, isPunchInDisabled: true, isPunchOutDisabled: false })

        if (frontFile && backFile) {
            const formData = new FormData()
            formData.append('punchIn', startTime)
            formData.append('punchOut', '')
            formData.append('totalTime', '00h 00m 00s')
            formData.append('type', punchType)
            formData.append('date', currentDate)
            formData.append('employee', employeeId)
            formData.append('company_id', company_id)
            formData.append('frontImage', frontFile)
            formData.append('backImage', backFile)
            if (agenda) formData.append('agenda', agenda)

            await dispatch(addPunch(formData)).unwrap();
        } else {

            const punchData = { punchIn: startTime, punchOut: '', totalTime: '00h 00m 00s', type: punchType, date: currentDate, employee: employeeId, company_id: company_id }
            await dispatch(addPunch(punchData)).unwrap();
        }

        startPunchInTimer(now.getTime())
    }

    const handlePunchIn = async () => {
        // FIELD type ke liye pehle meeting location ka photo lo
        if (punchType === 'FIELD' || punchType === 'HOME') {
            setShowPunchInImageModal(true)
            return
        }

        await doPunchIn()
    }

    const handlePunchInImageSubmit = async (frontFile: File, backFile: File, agenda: string) => {
        try {
            await doPunchIn(frontFile, backFile, agenda)
            setShowPunchInImageModal(false)
        } catch (err) {
            console.error('Error submitting punch in image:', err)
            alert('Failed to punch in. Please try again.')
        }
    }

    const handlePunchOut = async () => {
        if (!navigator.onLine) {
            setOfflineError('No Internet Connection. Please check your network and try again.')
            return
        }
        // Mobile restriction removed for all users
        // if (isMobileDevice) { ... }

        const latestPunch = punch?.length ? punch[punch.length - 1] : null;
        if (latestPunch?.type?.toUpperCase() === 'FIELD') {
            setShowFieldModal(true);
            return;
        }

        const now = new Date()
        const endTime = now.toLocaleTimeString('en-US', {
            hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit'
        })

        const confirmation = window.confirm('Are you sure you want to punch out?')
        if (!confirmation) return

        stopPunchTimer()

        const punchInTime = latestPunch?.punchIn || punchState.startTime || ''
        const computedDuration = calculateDuration(punchInTime, endTime)
        const finalTotalTime = (computedDuration && computedDuration !== '00h 00m 00s')
            ? computedDuration
            : (timer && timer !== '00h 00m 00s' ? timer : '00h 00m 00s')

        setPunchState({
            isPunchIn: false, startTime: '', endTime, totalTime: finalTotalTime,
            isPunchInDisabled: false, isPunchOutDisabled: true
        })
        setTimer(finalTotalTime)

        await dispatch(updatePunch({
            employeeId,
            punchData: {
                punchId: (latestPunch as any)?._id || latestPunch?.id,
                punchIn: punchInTime,
                punchOut: endTime,
                totalTime: finalTotalTime,
                date: selectedDate
            }
        })).unwrap()

        dispatch(fetchPunchByEmployeeAndDate({ employeeId, date: selectedDate }))
        dispatch(fetchTotalWorkingHours({ employeeId, date: selectedDate }))
    }

    const handleFieldSubmit = async (contacts: ContactEntry[], remarks: string) => {
        if (!navigator.onLine) {
            setOfflineError('No Internet Connection. Please check your network and try again.')
            return
        }
        const now = new Date();
        const endTime = now.toLocaleTimeString('en-US', {
            hour12: false,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });

        stopPunchTimer();

        const latestPunch = punch?.length ? punch[punch.length - 1] : null;
        const punchInTime = latestPunch?.punchIn || punchState.startTime || '';
        const computedDuration = calculateDuration(punchInTime, endTime);
        const finalTotalTime = (computedDuration && computedDuration !== '00h 00m 00s')
            ? computedDuration
            : (timer && timer !== '00h 00m 00s' ? timer : '00h 00m 00s');

        const punchData = {
            punchId: (latestPunch as any)?._id || latestPunch?.id,
            punchIn: punchInTime,
            punchOut: endTime,
            totalTime: finalTotalTime,
            date: selectedDate,
            contacts: contacts.map(c => ({
                ...c,
                remarks
            }))
        };

        await dispatch(updatePunch({ employeeId, punchData })).unwrap();

        setShowFieldModal(false);

        setPunchState(prev => ({
            ...prev,
            isPunchIn: false,
            endTime,
            totalTime: finalTotalTime,
            isPunchOutDisabled: true
        }));
        setTimer(finalTotalTime);

        dispatch(fetchPunchByEmployeeAndDate({ employeeId, date: selectedDate }));
    };

    // 👈 NEW: add a field meeting log WITHOUT switching type / punching out (front+back photo mandatory)
    const handleFieldLogSubmit = async (
        personName: string,
        contact: string,
        agenda: string,
        remarks: string,
        frontFile: File,
        backFile: File,
    ) => {
        if (!navigator.onLine) {
            setOfflineError('No Internet Connection. Please check your network and try again.')
            return
        }
        const formData = new FormData()
        formData.append('personName', personName)
        formData.append('contact', contact)
        formData.append('agenda', agenda)
        formData.append('remarks', remarks)
        formData.append('frontImage', frontFile)
        formData.append('backImage', backFile)

        try {
            const response = await fetch(
                `${process.env.NEXT_PUBLIC_APP_URL}/punch/field-log/${employeeId}`,
                { method: 'POST', body: formData }
            )

            if (!response.ok) {
                const err = await response.json().catch(() => ({}))
                throw new Error(err.message || 'Failed to add field meeting')
            }

            await response.json()

            setShowFieldLogModal(false)
            dispatch(fetchPunchByEmployeeAndDate({ employeeId, date: selectedDate }))
        } catch (err: any) {
            alert(err?.message || 'Failed to add field meeting. Please try again.')
        }
    }

    // ── NEW: switch active punch's type in place, WITHOUT punching out ──
    const handleTypeClick = async (newType: 'HOME' | 'OFFICE' | 'FIELD') => {
        if (newType === punchType) {
            if (newType === 'FIELD' && punchState.isPunchIn) {
                setShowFieldLogModal(true)
            }
            return
        }

        if (!punchState.isPunchIn) {
            setPunchType(newType)
            return
        }

        // if (isMobileDevice && !isWhitelistedUser) {
        //     alert('🚫 Mobile/Tablet devices are not allowed for switching type.')
        //     return
        // }

        // 👈 FIELD involved (switching TO FIELD ya FIELD SE switching) — front+back photo + agenda mandatory
        if (newType === 'FIELD' || punchType === 'FIELD') {
            setPendingSwitchType(newType)
            setShowSwitchImageModal(true)
            return
        }

        // HOME ↔ OFFICE — koi photo nahi chahiye, seedha confirm karke switch
        const confirmSwitch = window.confirm(`Switch from ${punchType} to ${newType}?`)
        if (!confirmSwitch) return

        await doSwitchType(newType)
    }

    // 👈 NEW: actual switch API call — front/back image + agenda ke saath, ya bina (HOME<->OFFICE)
    const doSwitchType = async (
        newType: 'HOME' | 'OFFICE' | 'FIELD',
        frontFile?: File,
        backFile?: File,
        agenda?: string,
    ) => {
        setSwitching(true)
        if (!navigator.onLine) {
            setOfflineError('No Internet Connection. Please check your network and try again.')
            setSwitching(false)
            return
        }
        try {
            let response: Response

            if (frontFile && backFile) {
                const formData = new FormData()
                formData.append('type', newType)
                formData.append('frontImage', frontFile)
                formData.append('backImage', backFile)
                formData.append('agenda', agenda || '')

                response = await fetch(
                    `${process.env.NEXT_PUBLIC_APP_URL}/punch/switch-type/${employeeId}`,
                    {
                        method: 'PUT',
                        body: formData, // 👈 Content-Type header mat lagao, browser khud set karega
                    }
                )
            } else {
                response = await fetch(
                    `${process.env.NEXT_PUBLIC_APP_URL}/punch/switch-type/${employeeId}`,
                    {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ type: newType }),
                    }
                )
            }

            if (!response.ok) {
                const err = await response.json().catch(() => ({}))
                throw new Error(err.message || 'Failed to switch punch type')
            }

            await response.json()

            setPunchType(newType)
            dispatch(fetchPunchByEmployeeAndDate({ employeeId, date: selectedDate }))
            dispatch(fetchTotalWorkingHours({ employeeId, date: selectedDate }))
        } catch (err: any) {
            alert(err?.message || 'Failed to switch punch type. Please try again.')
        } finally {
            setSwitching(false)
        }
    }


    const handleSwitchImageSubmit = async (frontFile: File, backFile: File, agenda: string) => {
        if (!pendingSwitchType) return
        try {
            await doSwitchType(pendingSwitchType, frontFile, backFile, agenda)
            setShowSwitchImageModal(false)
            setPendingSwitchType(null)
        } catch (err) {
            console.error('Error submitting switch image:', err)
            alert('Failed to switch type. Please try again.')
        }
    }

    useEffect(() => {
        if (punch.length > 0) {
            const latestPunch = punch[punch.length - 1];
            if (!latestPunch.punchOut) {
                setPunchState(prev => ({
                    ...prev, isPunchIn: true, startTime: latestPunch.punchIn,
                    isPunchInDisabled: true, isPunchOutDisabled: false
                }));
                if (latestPunch.type && ['HOME', 'OFFICE', 'FIELD'].includes(latestPunch.type)) {
                    setPunchType(latestPunch.type)
                }
            } else {
                const savedTotal = (latestPunch.totalTime && latestPunch.totalTime !== '00h 00m 00s')
                    ? latestPunch.totalTime
                    : calculateDuration(latestPunch.punchIn, latestPunch.punchOut);
                setPunchState(prev => ({
                    ...prev, isPunchIn: false, startTime: latestPunch.punchIn,
                    endTime: latestPunch.punchOut, totalTime: savedTotal,
                    isPunchInDisabled: false, isPunchOutDisabled: true
                }));
                setTimer(savedTotal);
            }
        }
    }, [punch]);

    useEffect(() => {
        return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
    }, [])

    const handlePreviousPunch = () => { if (currentPunchIndex > 0) setCurrentPunchIndex(currentPunchIndex - 1) }
    const handleNextPunch = () => { if (currentPunchIndex < punch.length - 1) setCurrentPunchIndex(currentPunchIndex + 1) }

    const handleAdminPunchEdit = async (field: 'punchIn' | 'punchOut' | 'totalTime') => {
        if (!canEditPunchTimes) {
            alert('Only admin or allowed employees can edit punch times.')
            return
        }

        const targetPunch = punch[currentPunchIndex] ?? punch[punch.length - 1]
        if (!targetPunch) {
            alert('No punch record available to edit.')
            return
        }

        const currentValue = field === 'punchIn'
            ? targetPunch.punchIn
            : field === 'punchOut'
                ? (targetPunch.punchOut || '')
                : (targetPunch.totalTime || '')

        const value = window.prompt(
            `Edit ${field === 'punchIn' ? 'Punch In time (HH:MM or HH:MM:SS)' : field === 'punchOut' ? 'Punch Out time (HH:MM or HH:MM:SS)' : 'Total Time (e.g. 08h 30m 00s)'}`,
            currentValue
        )

        if (value === null) return

        const normalized = value.trim()

        if (field !== 'totalTime' && normalized !== '') {
            const validTime = /^(?:[01]?\d|2[0-3]):[0-5]\d(?::[0-5]\d)?(?:\s*[AaPp][Mm])?$/.test(normalized)
            if (!validTime) {
                alert('Please enter a valid time in HH:MM or HH:MM:SS format.')
                return
            }
        }

        try {
            let punchInValue = targetPunch.punchIn || '00:00:00'
            let punchOutValue = targetPunch.punchOut || ''
            let totalTimeValue = targetPunch.totalTime || '00h 00m 00s'

            if (field === 'punchIn') {
                punchInValue = normalized
                // ⚠️ DO NOT set punchOut to '00:00' if punchOut is empty! Keep punchOut as-is!
                punchOutValue = targetPunch.punchOut || ''
                if (punchOutValue && punchOutValue !== '00:00' && punchOutValue !== '00:00:00') {
                    // Recalculate totalTime automatically if punchOut exists
                    totalTimeValue = calculateDuration(punchInValue, punchOutValue)
                } else {
                    totalTimeValue = '00h 00m 00s'
                }
            } else if (field === 'punchOut') {
                punchOutValue = normalized
                punchInValue = targetPunch.punchIn || '00:00:00'
                if (punchOutValue && punchOutValue !== '00:00' && punchOutValue !== '00:00:00') {
                    // Recalculate totalTime automatically
                    totalTimeValue = calculateDuration(punchInValue, punchOutValue)
                } else {
                    totalTimeValue = '00h 00m 00s'
                }
            } else if (field === 'totalTime') {
                punchInValue = targetPunch.punchIn || '00:00:00'
                punchOutValue = targetPunch.punchOut || ''
                totalTimeValue = normalized || '00h 00m 00s'
            }

            const payload: { punchId?: string; punchIn: string; punchOut: string; totalTime: string; date?: string } = {
                punchId: (targetPunch as any)?._id || targetPunch?.id,
                punchIn: punchInValue,
                punchOut: punchOutValue,
                totalTime: totalTimeValue,
                date: selectedDate
            }

            await dispatch(updatePunch({ employeeId, punchData: payload })).unwrap()
            dispatch(fetchPunchByEmployeeAndDate({ employeeId, date: selectedDate }))
            dispatch(fetchTotalWorkingHours({ employeeId, date: selectedDate }))
        } catch (err: any) {
            alert(err?.message || 'Failed to update punch time.')
        }
    }

    if (loading) {
        return <div className="flex justify-center items-center h-48">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
        </div>
    }

    if (error) {
        return <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative">Error: {error}</div>
    }

    const currentPunch = punch.length > 0 ? punch[currentPunchIndex] : null
    const isPunchDisabledDueToMobile = false; // Mobile allowed for everyone
    const latestActivePunch = punch?.length ? punch[punch.length - 1] : null;
    const canAddFieldLog = punchType === 'FIELD' && punchState.isPunchIn && !isPunchDisabledDueToMobile;

    // ─── Minimal View ──────────────────────────────────────────────────────────
    if (isMinimalView) {
        const punchInTime = punchState.startTime ? new Date(`1970-01-01T${punchState.startTime}`) : null;
        const referenceTime9AM = new Date('1970-01-01T09:00:00');
        const referenceTime10_15AM = new Date('1970-01-01T10:15:00');
        let punchMessage = '';
        // if (punchInTime) {
        //     if (punchInTime <= referenceTime10_15AM && punchInTime >= referenceTime9AM) {
        //         punchMessage = 'Good Morning! Have a great day at work.';
        //     } else if (punchInTime > referenceTime10_15AM) {
        //         punchMessage = 'You are marked as Late Today.';
        //     }
        // }

        return (
            <>
                {/* Offline Snackbar */}
                <Snackbar
                    open={!!offlineError}
                    autoHideDuration={6000}
                    onClose={() => setOfflineError(null)}
                    anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
                >
                    <MuiAlert onClose={() => setOfflineError(null)} severity="error" sx={{ width: '100%', fontSize: '16px', fontWeight: 'bold' }}>
                        {offlineError}
                    </MuiAlert>
                </Snackbar>

                {/* newcode */}
                {/* {userData &&
                    (!userData?.personalDetails ||
                        !userData?.bankDetails ||
                        !userData?.documents) && (
                        <Snackbar
                            open={openProfileSnackbar}
                            autoHideDuration={5000}
                            onClose={() => setOpenProfileSnackbar(false)}
                            anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
                            sx={{
                                top: '70px !important',
                            }}
                        >
                            <MuiAlert
                                elevation={3}
                                variant="filled"
                                severity="info"
                                onClick={() => navigateToProfile(userData?._id)}
                                sx={{
                                    cursor: 'pointer',
                                    alignItems: 'center',
                                    background: 'linear-gradient(90deg, #1e3a8a 0%, #2563eb 100%)',
                                    color: '#fff',
                                    borderRadius: '10px',
                                    fontSize: '18px',
                                    fontWeight: 500,
                                    py: 0.4,
                                    px: 1.2,
                                    minWidth: '260px',
                                    boxShadow: '0 4px 14px rgba(37,99,235,0.25)',
                                    '& .MuiAlert-icon': {
                                        color: 'red',
                                        padding: '4px 0',

                                    },
                                    '& .MuiAlert-message': {
                                        padding: '6px 0'
                                    }
                                }}
                            >
                                Complete your HRMS profile details
                            </MuiAlert>
                        </Snackbar>
                    )} */}

                {/* Field Punch In Image Modal */}
                {showPunchInImageModal && (
                    <PunchInImageModal
                        onClose={() => setShowPunchInImageModal(false)}
                        onSubmit={handlePunchInImageSubmit}
                    />
                )}

                {showSwitchImageModal && (
                    <SwitchTypeImageModal
                        targetType={pendingSwitchType}
                        onClose={() => {
                            setShowSwitchImageModal(false)
                            setPendingSwitchType(null)
                        }}
                        onSubmit={handleSwitchImageSubmit}
                    />
                )}

                {/* Field Meeting Log Modal — add meeting without switching/punching out */}
                {showFieldLogModal && (
                    <FieldLogModal
                        onClose={() => setShowFieldLogModal(false)}
                        onSubmit={handleFieldLogSubmit}
                    />
                )}

                {showFieldModal && (
                    <FieldPunchOutModal
                        onClose={() => setShowFieldModal(false)}
                        onSubmit={handleFieldSubmit}
                    />
                )}

                {/* Working Hours Modal */}
                {showHoursModal && (
                    <WorkingHoursModal
                        totalWorkingHours={totalWorkingHours}
                        selectedDate={selectedDate}
                        onClose={() => setShowHoursModal(false)}
                        punch={punch}
                    />
                )}

                {lightboxSrc && (
                    <ImageLightbox src={lightboxSrc} onClose={() => setLightboxSrc(null)} />
                )}

                <div
                    className="flex flex-col justify-between gap-4 p-5 rounded-2xl h-full text-white"
                    style={{
                        background:
                            settings.mode === 'dark'
                                ? 'linear-gradient(135deg, #171547 0%, #262075 60%, #312E81 100%)'
                                : 'linear-gradient(135deg, #272178 0%, #352D9E 52%, #3B2FD9 100%)',
                        border: '1px solid rgba(255, 255, 255, 0.14)',
                        boxShadow:
                            settings.mode === 'dark'
                                ? '0 8px 24px rgba(0, 0, 0, 0.36)'
                                : '0 8px 24px rgba(39, 33, 120, 0.22)',
                    }}
                >
                    {isPunchDisabledDueToMobile && (
                        <div className="text-center font-bold text-red-200 bg-red-900/40 p-1.5 rounded-lg w-full border border-red-400/50 text-xs">
                            🚫 Mobile devices cannot Punch In/Out. Use Desktop/Laptop.
                        </div>
                    )}

                    {/* Top Greeting Banner */}
                    {/* <div
                        className={`w-full text-center text-xs font-semibold px-3 py-1.5 rounded-xl border ${
                            punchMessage.includes('Late')
                                ? 'bg-amber-400/15 border-amber-300/35 text-amber-200'
                                : 'bg-white/10 border-white/15 text-white/95'
                        }`}
                    >
                        {punchMessage || 'Good Morning! Have a great day at work.'}
                    </div> */}

                    {/* Top Header: Avatar + Name/Designation + Take Break & Raise Query Pills */}
                    <div className="flex items-center justify-between gap-3 w-full pb-3 border-b border-white/15">
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                            <div className="relative group cursor-pointer shrink-0" onClick={() => navigateToProfile(userData?._id)}>
                                {userData?.image ? (
                                    <img
                                        alt={userData?.first_name || 'User'}
                                        src={userData.image}
                                        className="w-12 h-12 rounded-full border-2 border-white/75 object-cover"
                                    />
                                ) : (
                                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-orange-500 to-pink-500 flex items-center justify-center text-white font-bold text-base border-2 border-white/40">
                                        {`${userData?.first_name?.[0] || ''}${userData?.last_name?.[0] || ''}`.toUpperCase() || 'U'}
                                    </div>
                                )}
                                <span
                                    className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-[#272178] ${punchState.isPunchIn ? 'bg-emerald-400' : 'bg-slate-300'
                                        }`}
                                />
                            </div>

                            <div className="min-w-0 flex-1">
                                <p
                                    onClick={() => navigateToProfile(userData?._id)}
                                    className="text-white font-bold text-sm truncate cursor-pointer hover:underline"
                                >
                                    {userData?.first_name} {userData?.last_name}
                                </p>
                                <p className="text-white/75 text-xs truncate">{userDesg || 'Employee'}</p>
                            </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
                            <button
                                onClick={(e) => { e.stopPropagation(); router.push('/breaksheets') }}
                                className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 border border-white/15 text-white text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors"
                            >
                                Take Break
                            </button>
                            <button
                                onClick={(e) => { e.stopPropagation(); router.push('/queries') }}
                                className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 border border-white/15 text-white text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors"
                            >
                                Raise Query
                            </button>
                        </div>
                    </div>

                    {/* Centered Hero: Date, Live Timer, Working Hours Summary & Work Mode */}
                    <div className="flex flex-col items-center justify-center text-center gap-2.5 w-full flex-1 py-1">
                        <div className="px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold tracking-wider uppercase text-white/85">
                            {new Date().toLocaleDateString('en-US', { weekday: 'long' }).toUpperCase()} ·{' '}
                            {new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase()}
                        </div>

                        <div className="text-5xl font-extrabold tracking-tight text-white tabular-nums leading-none py-0.5">
                            {punchState.isPunchIn && timer
                                ? timer.replace(/h /g, ':').replace(/m /g, ':').replace(/s$/g, '')
                                : '00:00:00'}
                        </div>

                        {/* <button
                            type="button"
                            onClick={() => setShowHoursModal(true)}
                            className="text-center text-xs text-white/90 hover:text-white transition-colors cursor-pointer bg-white/10 hover:bg-white/15 border border-white/15 rounded-full px-3.5 py-1 flex items-center justify-center gap-1.5 flex-wrap"
                            title="View Working Hours Breakdown"
                        >
                            <span>
                                Aaj ka kaam time:{' '}
                                <strong className="text-white font-bold">
                                    {`${totalWorkingHours?.total?.h || totalWorkingHours?.total?.hours || 0}h ${totalWorkingHours?.total?.m || totalWorkingHours?.total?.minutes || 0}m`}
                                </strong>
                            </span>
                            <span className="opacity-60">·</span>
                            <span className="text-white/85">View breakdown</span>
                        </button> */}

                        {/* Work Mode Segmented Pill Toggle */}
                        <div className="flex flex-col gap-2 w-full items-center pt-1">
                            <div className="inline-flex items-center p-1 rounded-xl bg-white/15 border border-white/15 gap-1">
                                {(['HOME', 'OFFICE', 'FIELD'] as const).map((t) => {
                                    const label = t.charAt(0) + t.slice(1).toLowerCase()
                                    const isActive = punchType === t

                                    return (
                                        <button
                                            key={t}
                                            onClick={() => handleTypeClick(t)}
                                            disabled={switching || disablePunch || isPunchDisabledDueToMobile}
                                            className={`px-5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer border-0 ${isActive
                                                ? 'bg-white text-[#272178] shadow-sm font-bold'
                                                : 'bg-transparent text-white/85 hover:text-white hover:bg-white/10'
                                                } ${switching || isPunchDisabledDueToMobile ? 'opacity-50 cursor-not-allowed' : ''}`}
                                            title={punchState.isPunchIn ? 'Switch active punch to this type (no punch-out needed)' : ''}
                                        >
                                            {switching && !isActive ? '...' : label}
                                        </button>
                                    )
                                })}
                            </div>

                            {canAddFieldLog && (
                                <button
                                    onClick={() => setShowFieldLogModal(true)}
                                    className="flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white border-0 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer w-full transition-colors"
                                >
                                    <span>🤝 Add Field Meeting</span>
                                    {latestActivePunch?.contacts?.length > 0 && (
                                        <span className="bg-white/25 rounded-full px-2 py-0.5 text-[11px]">
                                            {latestActivePunch.contacts.length}
                                        </span>
                                    )}
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Bottom Action Buttons (Day Begin / Day End) & Status Line */}
                    <div className="flex flex-col gap-2 w-full">
                        <div className="grid grid-cols-2 gap-3 w-full">
                            <button
                                onClick={handlePunchIn}
                                disabled={punchState.isPunchInDisabled || disablePunch || isPunchDisabledDueToMobile}
                                className={`py-2.5 px-4 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-1.5 border ${punchState.isPunchInDisabled || disablePunch || isPunchDisabledDueToMobile
                                    ? 'bg-white/15 text-white/55 border-white/15 cursor-not-allowed'
                                    : 'bg-green-500 hover:bg-green-600 text-white border-green-400 shadow-md cursor-pointer'
                                    }`}
                                title={isPunchDisabledDueToMobile ? 'Mobile devices not allowed. Use Desktop/Laptop.' : ''}
                            >
                                {!punchState.isPunchInDisabled && <span>▶</span>}
                                <span>Day Begin</span>
                            </button>

                            <button
                                onClick={handlePunchOut}
                                disabled={punchState.isPunchOutDisabled || disablePunch || isPunchDisabledDueToMobile}
                                className={`py-2.5 px-4 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-1.5 border ${punchState.isPunchOutDisabled || disablePunch || isPunchDisabledDueToMobile
                                    ? 'bg-white/10 text-white/45 border-white/20 cursor-not-allowed'
                                    : 'bg-rose-500 hover:bg-rose-600 text-white border-rose-400 shadow-md cursor-pointer'
                                    }`}
                                title={isPunchDisabledDueToMobile ? 'Mobile devices not allowed. Use Desktop/Laptop.' : ''}
                            >
                                <span>Day End</span>
                            </button>
                        </div>

                        <div className="text-xs text-white/75 flex items-center justify-between gap-2">
                            <span>
                                {punchState.isPunchIn && punchState.startTime
                                    ? `Day Begin: ${punchState.startTime}`
                                    : punchState.endTime
                                        ? `Day End: ${punchState.endTime}`
                                        : 'Abhi tak Day Begin nahi kiya'}
                            </span>
                            <button
                                type="button"
                                onClick={() => setShowHoursModal(true)}
                                className="text-white/80 hover:text-white underline bg-transparent border-0 p-0 cursor-pointer text-[11px] font-medium"
                            >
                                View BreakDown
                            </button>
                        </div>
                    </div>
                </div>
            </>

        );
    }

    // ─── Full View ─────────────────────────────────────────────────────────────
    return (
        <>
            {/* Offline Snackbar */}
            <Snackbar
                open={!!offlineError}
                autoHideDuration={6000}
                onClose={() => setOfflineError(null)}
                anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
            >
                <MuiAlert onClose={() => setOfflineError(null)} severity="error" sx={{ width: '100%', fontSize: '16px', fontWeight: 'bold' }}>
                    {offlineError}
                </MuiAlert>
            </Snackbar>

            {/* Field Punch In Image Modal */}
            {showPunchInImageModal && (
                <PunchInImageModal
                    punchType={punchType}
                    onClose={() => setShowPunchInImageModal(false)}
                    onSubmit={handlePunchInImageSubmit}
                />
            )}

            {/* FIELD type switch photo + agenda modal */}
            {showSwitchImageModal && (
                <SwitchTypeImageModal
                    targetType={pendingSwitchType}
                    onClose={() => {
                        setShowSwitchImageModal(false)
                        setPendingSwitchType(null)
                    }}
                    onSubmit={handleSwitchImageSubmit}
                />
            )}

            {/* Field Meeting Log Modal — add meeting without switching/punching out */}
            {showFieldLogModal && (
                <FieldLogModal
                    onClose={() => setShowFieldLogModal(false)}
                    onSubmit={handleFieldLogSubmit}
                />
            )}

            {/* Field Punch Out Modal */}
            {showFieldModal && (
                <FieldPunchOutModal
                    onClose={() => setShowFieldModal(false)}
                    onSubmit={handleFieldSubmit}
                />
            )}


            {showHoursModal && (
                <WorkingHoursModal
                    totalWorkingHours={totalWorkingHours}
                    selectedDate={selectedDate}
                    onClose={() => setShowHoursModal(false)}
                    punch={punch}
                />
            )}

            {lightboxSrc && (
                <ImageLightbox src={lightboxSrc} onClose={() => setLightboxSrc(null)} />
            )}

            <div className="max-w-6xl mx-auto py-4">
                <div className="bg-white rounded-xl shadow-xl overflow-hidden relative">
                    {/* Switching Line Loader */}
                    {switching && (
                        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '4px', backgroundColor: '#e0f2fe', overflow: 'hidden', zIndex: 50 }}>
                            <div style={{
                                height: '100%', backgroundColor: '#2563eb', width: '50%',
                                animation: 'indeterminate 1.5s infinite linear', transformOrigin: '0% 50%',
                            }} />
                            <style>
                                {`@keyframes indeterminate {
                                    0% { transform: translateX(-100%) scaleX(0.2); }
                                    20% { transform: translateX(-50%) scaleX(0.5); }
                                    100% { transform: translateX(200%) scaleX(0.2); }
                                }`}
                            </style>
                        </div>
                    )}

                    {isPunchDisabledDueToMobile && (
                        <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 text-center mt-1">
                            <p className="font-bold">🚫 Mobile Device Detected</p>
                            <p className="text-sm">Punch In/Out is only allowed from Desktop or Laptop computers.</p>
                        </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2">
                        {/* Clock */}
                        <div className="bg-gray-100 flex flex-col items-center justify-center p-8">
                            <div className="relative w-32 h-32 rounded-full border border-gray-300 bg-white shadow-md">
                                <div className="absolute w-1 h-10 bg-black top-1/2 left-1/2 transform -translate-x-1/2 origin-bottom transition-transform duration-100"
                                    style={{ transform: `translateY(-100%) rotate(${(currentDateTime.getHours() % 12) * 30 + currentDateTime.getMinutes() / 2}deg)` }} />
                                <div className="absolute w-0.5 h-14 bg-black top-1/2 left-1/2 transform -translate-x-1/2 origin-bottom transition-transform duration-100"
                                    style={{ transform: `translateY(-100%) rotate(${currentDateTime.getMinutes() * 6}deg)` }} />
                                <div className="absolute w-0.5 h-16 bg-red-500 top-1/2 left-1/2 transform -translate-x-1/2 origin-bottom transition-transform duration-100"
                                    style={{ transform: `translateY(-100%) rotate(${currentDateTime.getSeconds() * 6}deg)` }} />
                                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-full overflow-hidden opacity-60">
                                    <img src={logoUrl} alt="Company Logo" className="w-full h-full object-cover" />
                                </div>
                                {Array.from({ length: 12 }).map((_, index) => {
                                    const angle = (index + 1) * 30
                                    const x = 50 + 38 * Math.cos((angle - 90) * (Math.PI / 180))
                                    const y = 50 + 38 * Math.sin((angle - 90) * (Math.PI / 180))
                                    return (
                                        <div key={index} className="absolute font-bold text-sm"
                                            style={{ top: `${y}%`, left: `${x}%`, transform: 'translate(-50%, -50%)' }}>
                                            {index + 1}
                                        </div>
                                    )
                                })}
                            </div>
                            <h3 className="mt-4 text-xl font-semibold text-gray-800">
                                {currentDateTime.toLocaleDateString('en-US', { weekday: 'long' })}
                            </h3>
                            <h3 className="mt-2 text-xl font-semibold text-gray-800">
                                {currentDateTime.toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })}
                            </h3>
                        </div>

                        {/* Punch buttons */}
                        <div className="bg-blue-50 flex flex-col items-center justify-center p-8">
                            <div className="text-blue-600 mb-4">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                            </div>
                            <h2 className="text-xl font-semibold text-gray-600 mb-4">Daily Check In/Out</h2>

                            {punchState.isPunchIn && (
                                <div className="text-3xl font-bold text-blue-600 mb-4">{timer}</div>
                            )}

                            <div className="flex gap-2 mb-4">
                                {['HOME', 'OFFICE', 'FIELD'].map((t) => (
                                    <button
                                        key={t}
                                        onClick={() => handleTypeClick(t as any)}
                                        disabled={switching || disablePunch || isPunchDisabledDueToMobile}
                                        className={`px-3 py-1 rounded text-xs font-medium ${punchType === t ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 border border-gray-300'} ${switching || isPunchDisabledDueToMobile ? 'opacity-50 cursor-not-allowed' : ''}`}
                                        title={punchState.isPunchIn ? 'Switch active punch to this type (no punch-out needed)' : ''}
                                    >
                                        {switching && punchType !== t ? '...' : t}
                                    </button>
                                ))}
                            </div>

                            {/* 👈 Add Field Meeting button removed per user request */}
                            <div className="flex gap-4">
                                <button
                                    onClick={handlePunchIn}
                                    disabled={punchState.isPunchInDisabled || disablePunch || !isCurrentDate || isPunchDisabledDueToMobile}
                                    className={`flex items-center px-4 py-2 rounded-lg font-medium transition-colors duration-300 ${punchState.isPunchInDisabled || disablePunch || !isCurrentDate || isPunchDisabledDueToMobile
                                        ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                        : 'bg-green-500 hover:bg-green-600 text-white'
                                        }`}
                                    title={
                                        isPunchDisabledDueToMobile ? "Mobile devices not allowed. Use Desktop/Laptop."
                                            : disablePunch ? "Managers can't punch in for team members."
                                                : !isCurrentDate ? "Punch-In available for today only." : ''
                                    }
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
                                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                                    </svg>
                                    Day Begin
                                </button>

                                <button
                                    onClick={handlePunchOut}
                                    disabled={punchState.isPunchOutDisabled || disablePunch || isPunchDisabledDueToMobile}
                                    className={`flex items-center px-4 py-2 rounded-lg font-medium transition-colors duration-300 ${punchState.isPunchOutDisabled || disablePunch || isPunchDisabledDueToMobile
                                        ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                        : 'bg-red-500 hover:bg-red-600 text-white'
                                        }`}
                                    title={
                                        isPunchDisabledDueToMobile ? "Mobile devices not allowed. Use Desktop/Laptop."
                                            : disablePunch ? "Managers can't punch out for team members." : ''
                                    }
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
                                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8 7a1 1 0 00-1 1v4a1 1 0 001 1h4a1 1 0 001-1V8a1 1 0 00-1-1H8z" clipRule="evenodd" />
                                    </svg>
                                    Day Out
                                </button>
                            </div>
                        </div>

                        {/* Attendance Logs */}
                        <div className="col-span-1 md:col-span-2 flex flex-col items-center justify-center p-8 border-t border-gray-200">
                            <h2 className="text-xl font-semibold text-gray-800 mb-6">Attendance Logs</h2>
                            {currentPunch?.type && (
                                <div className="mb-4">
                                    <span
                                        className={`px-4 py-1.5 rounded-full text-sm font-semibold ${currentPunch.type === 'HOME'
                                            ? 'bg-green-100 text-green-700'
                                            : currentPunch.type === 'FIELD'
                                                ? 'bg-yellow-100 text-yellow-700'
                                                : 'bg-blue-100 text-blue-700'
                                            }`}
                                    >
                                        {currentPunch.type === 'HOME' ? '🏠 HOME' : currentPunch.type === 'FIELD' ? '🚶 FIELD' : '🏢 OFFICE'}
                                    </span>
                                </div>
                            )}
                            <div className="grid grid-cols-3 gap-4 w-full mb-6 text-center">
                                <div className="flex flex-col">
                                    <h4 className="font-semibold text-gray-700 mb-2">Day Begin</h4>
                                    {/* <div className="text-gray-600">
                                        {currentPunch?.createdAt
                                            ? new Date(currentPunch.createdAt).toLocaleTimeString("en-IN", {
                                                timeZone: "Asia/Kolkata",
                                                hour: "2-digit",
                                                minute: "2-digit",
                                                second: "2-digit",
                                                hour12: false,
                                            })
                                            : "-"}
                                    </div>                             */}
                                    <div className="text-gray-600 flex items-center justify-center gap-2">
                                        <span>{currentPunch?.punchIn || "-"}</span>
                                        {canEditPunchTimes && (
                                            <button
                                                type="button"
                                                onClick={() => handleAdminPunchEdit('punchIn')}
                                                className="px-2 py-1 text-[10px] rounded bg-blue-100 text-blue-700 hover:bg-blue-200"
                                            >
                                                Edit
                                            </button>
                                        )}
                                    </div>
                                </div>
                                <div className="flex flex-col">
                                    <h4 className="font-semibold text-gray-700 mb-2">Day End</h4>
                                    {/* <div className="text-gray-600">
                                        {currentPunch?.updatedAt && currentPunch?.punchOut
                                            ? new Date(currentPunch.updatedAt).toLocaleTimeString("en-IN", {
                                                timeZone: "Asia/Kolkata",
                                                hour: "2-digit",
                                                minute: "2-digit",
                                                second: "2-digit",
                                                hour12: false,
                                            })
                                            : "-"}
                                    </div>   */}

                                    <div className="text-gray-600 flex items-center justify-center gap-2">
                                        <span>{currentPunch?.punchOut && currentPunch.punchOut !== '00:00' && currentPunch.punchOut !== '00:00:00' ? currentPunch.punchOut : "-"}</span>
                                        {canEditPunchTimes && (
                                            <button
                                                type="button"
                                                onClick={() => handleAdminPunchEdit('punchOut')}
                                                className="px-2 py-1 text-[10px] rounded bg-blue-100 text-blue-700 hover:bg-blue-200"
                                            >
                                                Edit
                                            </button>
                                        )}
                                    </div>
                                </div>
                                <div className="flex flex-col">
                                    <h4 className="font-semibold text-gray-700 mb-2">Total Time</h4>
                                    <div className="text-gray-600 flex items-center justify-center gap-2">
                                        <span>{(() => {
                                            if (currentPunch?.totalTime && currentPunch.totalTime !== '00h 00m 00s' && currentPunch.totalTime !== '-' && !currentPunch.totalTime.includes('NaN')) {
                                                return currentPunch.totalTime;
                                            }
                                            if (currentPunch?.punchIn && currentPunch?.punchOut && currentPunch.punchOut !== '00:00' && currentPunch.punchOut !== '00:00:00') {
                                                const computed = calculateDuration(currentPunch.punchIn, currentPunch.punchOut);
                                                if (computed && computed !== '00h 00m 00s') return computed;
                                            }
                                            return currentPunch?.totalTime || '-';
                                        })()}</span>
                                        {canEditPunchTimes && (
                                            <button
                                                type="button"
                                                onClick={() => handleAdminPunchEdit('totalTime')}
                                                className="px-2 py-1 text-[10px] rounded bg-blue-100 text-blue-700 hover:bg-blue-200"
                                            >
                                                Edit
                                            </button>
                                        )}
                                    </div>
                                </div>

                            </div>

                            {currentPunch?.punchInImage && (
                                <div className="mb-6 flex flex-col items-center">
                                    <h4 className="font-semibold text-gray-700 mb-2 text-sm">Punch In Photo</h4>
                                    <img
                                        src={currentPunch.punchInImage}
                                        alt="Punch in location"
                                        onClick={() => setLightboxSrc(currentPunch.punchInImage)}
                                        className="w-40 h-40 object-cover rounded-lg border border-gray-200 cursor-zoom-in hover:opacity-90 transition-opacity"
                                    />
                                    <span className="text-xs text-blue-500 mt-1">🔍 Tap to view full</span>
                                </div>
                            )}

                            <div className="flex gap-4">
                                <button onClick={handlePreviousPunch} disabled={currentPunchIndex === 0}
                                    className={`px-4 py-2 rounded-lg border transition-colors duration-300 ${currentPunchIndex === 0 ? 'border-gray-300 text-gray-400 cursor-not-allowed' : 'border-blue-500 text-blue-500 hover:bg-blue-50'}`}>
                                    Previous
                                </button>
                                <button onClick={handleNextPunch} disabled={currentPunchIndex === punch.length - 1}
                                    className={`px-4 py-2 rounded-lg border transition-colors duration-300 ${currentPunchIndex === punch.length - 1 ? 'border-gray-300 text-gray-400 cursor-not-allowed' : 'border-blue-500 text-blue-500 hover:bg-blue-50'}`}>
                                    Next
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Total bar */}
                    <div className="bg-[#1a237e] p-6 text-center">
                        <h3 className="text-gray-200 text-lg font-semibold mb-2">
                            Total Working Hours of {selectedDate}
                        </h3>
                        <div className="text-2xl font-bold text-blue-400 mb-4">
                            {`${totalWorkingHours?.total?.h || 0}h ${totalWorkingHours?.total?.m || 0}m ${totalWorkingHours?.total?.s || 0}s`}
                        </div>
                        <button
                            onClick={() => setShowHoursModal(true)}
                            style={{
                                display: 'inline-flex', alignItems: 'center', gap: '6px',
                                background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.25)',
                                borderRadius: '10px', padding: '8px 20px', color: '#fff',
                                fontSize: '13px', fontWeight: 600, cursor: 'pointer', letterSpacing: '0.03em',
                            }}
                        >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" />
                            </svg>
                            View Breakdown (Home / Office / Field)
                        </button>
                    </div>
                </div>
            </div>
        </>
    )
}

export default PunchInOut
