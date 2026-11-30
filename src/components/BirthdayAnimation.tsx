'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Avatar,
  Box,
  Button,
  Chip,
  Dialog,
  Fab,
  IconButton,
  Tooltip,
  Typography
} from '@mui/material'
import {
  ArrowForward as ArrowForwardIcon,
  AutoAwesome as AutoAwesomeIcon,
  Cake as CakeIcon,
  Celebration as CelebrationIcon,
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
  Close as CloseIcon,
  Favorite as FavoriteIcon,
  MusicNote as MusicNoteIcon,
  Pause as PauseIcon,
  PlayArrow as PlayArrowIcon,
  VolumeOff as VolumeOffIcon,
  Whatshot as WhatshotIcon,
  WorkspacePremium as CrownIcon
} from '@mui/icons-material'

interface BirthdayPerson {
  _id: string
  first_name: string
  last_name?: string
  dob?: string
  image?: string
  designation?: string
  isSelf?: boolean
}

const CHILDHOOD_PHOTOS = [
  { src: '/images/ceo-birthday/photo-2.jpg', caption: 'Where the journey began ✨', tilt: '-2deg' },
  { src: '/images/ceo-birthday/photo-4.jpg', caption: 'Pure joy & big dreams 🌟', tilt: '1.6deg' },
  { src: '/images/ceo-birthday/photo-5.jpg', caption: 'Young thinker in the making 💭', tilt: '-1.2deg' },
  { src: '/images/ceo-birthday/photo-6.jpg', caption: 'Sunshine & fearless energy ☀️', tilt: '1.8deg' },
  { src: '/images/ceo-birthday/photo-9.jpg', caption: 'Ready to roll & lead 🚀', tilt: '-1.5deg' },
  { src: '/images/ceo-birthday/photo-10.jpg', caption: 'Eyes on the horizon 🌍', tilt: '1.2deg' }
]

const LEADERSHIP_PHOTOS = [
  { src: '/images/ceo-birthday/photo-8.jpg', tag: 'MD Swag', caption: 'Style, grace & leadership 👑', featured: true, pos: 'center 65%' },
  { src: '/images/ceo-birthday/photo-1.jpg', tag: 'Leadership', caption: 'Leading from the front 💼', featured: false, pos: 'center 20%' },
  { src: '/images/ceo-birthday/photo-7.jpg', tag: 'Visionary', caption: 'Visionary & unstoppable ✨', featured: false, pos: 'center 72%' },
  { src: '/images/ceo-birthday/photo-3.jpg', tag: 'Chill Mode', caption: 'Living life to the fullest 🌊', featured: false, pos: 'center 62%' },
  { src: '/images/ceo-birthday/photo-11.jpg', tag: 'Travel', caption: 'Memories around the world 🎉', featured: false, pos: 'center 22%' },
  { src: '/images/ceo-birthday/photo-12.jpg', tag: 'Brothers', caption: 'Unbreakable bond & vibes 🤝', featured: false, pos: 'center 26%' },
  { src: '/images/ceo-birthday/photo-13.jpg', tag: 'Throwback', caption: 'Golden days & brotherhood 🔥', featured: false, pos: 'center 35%' }
]

const ALL_REEL_PHOTOS = [...LEADERSHIP_PHOTOS, ...CHILDHOOD_PHOTOS.map(p => ({ ...p, tag: 'Childhood', featured: false }))]

const API = process.env.NEXT_PUBLIC_APP_URL || ''

const isBirthdayToday = (dobString?: string): boolean => {
  if (!dobString) return false
  const today = new Date()
  const todayMonth = today.getMonth() + 1
  const todayDate = today.getDate()

  let dobMonth: number | undefined
  let dobDate: number | undefined

  const clean = String(dobString).trim()
  if (clean.includes('T')) {
    const d = new Date(clean)
    if (!isNaN(d.getTime())) {
      dobMonth = d.getMonth() + 1
      dobDate = d.getDate()
    }
  } else if (clean.includes('-')) {
    const parts = clean.split('-')
    if (parts[0].length === 4) {
      dobMonth = parseInt(parts[1], 10)
      dobDate = parseInt(parts[2].substring(0, 2), 10)
    } else if (parts.length >= 2) {
      dobDate = parseInt(parts[0], 10)
      dobMonth = parseInt(parts[1], 10)
    }
  } else {
    const d = new Date(clean)
    if (!isNaN(d.getTime())) {
      dobMonth = d.getMonth() + 1
      dobDate = d.getDate()
    }
  }

  return todayMonth === dobMonth && todayDate === dobDate
}

const getInitials = (first?: string, last?: string) =>
  `${(first || '')[0] || ''}${(last || '')[0] || ''}`.toUpperCase() || 'AA'

const CONFETTI_COLORS = [
  '#fbbf24',
  '#f472b6',
  '#34d399',
  '#60a5fa',
  '#a78bfa',
  '#fb7185',
  '#fde047',
  '#38bdf8'
]

export default function BirthdayAnimation({ userId }: { userId?: string }) {
  const [open, setOpen] = useState(false)
  const [dismissed, setDismissed] = useState(false)
  const [birthdayPeople, setBirthdayPeople] = useState<BirthdayPerson[]>([])
  const [activeIndex, setActiveIndex] = useState(0)
  const [photoIndex, setPhotoIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(true)
  const [burstKey, setBurstKey] = useState(0)
  const [cheerCount, setCheerCount] = useState(0)
  const [wahCounts, setWahCounts] = useState<[number, number, number]>([21, 18, 14])
  const [surpriseIndex, setSurpriseIndex] = useState<number | null>(null)
  const [musicPlaying, setMusicPlaying] = useState(false)

  const audioCtxRef = useRef<AudioContext | null>(null)
  const musicTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const musicActiveRef = useRef(false)
  const touchStartXRef = useRef<number | null>(null)

  const stopBirthdayMusic = useCallback(() => {
    musicActiveRef.current = false
    setMusicPlaying(false)
    if (musicTimerRef.current) {
      clearTimeout(musicTimerRef.current)
      musicTimerRef.current = null
    }
    if (audioCtxRef.current && audioCtxRef.current.state === 'running') {
      audioCtxRef.current.suspend().catch(() => { })
    }
  }, [])

  const startBirthdayMusic = useCallback(() => {
    if (typeof window === 'undefined') return
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext
    if (!AudioCtx) return

    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx()
    }
    const ctx = audioCtxRef.current
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => { })
    }

    musicActiveRef.current = true
    setMusicPlaying(true)

    // Warm "Happy Birthday" music-box melody in F Major: [freqHz, durationSec, bassHz?]
    const MELODY: Array<[number, number, number?]> = [
      [261.63, 0.35, 174.61], [261.63, 0.25], [293.66, 0.55], [261.63, 0.55], [349.23, 0.55], [329.63, 1.05, 130.81],
      [261.63, 0.35, 130.81], [261.63, 0.25], [293.66, 0.55], [261.63, 0.55], [392.0, 0.55], [349.23, 1.05, 174.61],
      [261.63, 0.35, 174.61], [261.63, 0.25], [523.25, 0.55], [440.0, 0.55], [349.23, 0.55, 116.54], [329.63, 0.55], [293.66, 0.95],
      [466.16, 0.35, 116.54], [466.16, 0.25], [440.0, 0.55], [349.23, 0.55, 130.81], [392.0, 0.55], [349.23, 1.25, 174.61]
    ]

    let stepIdx = 0

    const playNote = (freq: number, dur: number, bassFreq?: number) => {
      if (!musicActiveRef.current || !audioCtxRef.current) return
      const now = ctx.currentTime

      // Soft chime voice
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(freq, now)
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.exponentialRampToValueAtTime(0.11, now + 0.03)
      gain.gain.exponentialRampToValueAtTime(0.0008, now + dur * 1.15)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + dur * 1.2)

      // Subtle warm harmonic shimmer
      const osc2 = ctx.createOscillator()
      const gain2 = ctx.createGain()
      osc2.type = 'sine'
      osc2.frequency.setValueAtTime(freq * 2, now)
      gain2.gain.setValueAtTime(0.0001, now)
      gain2.gain.exponentialRampToValueAtTime(0.025, now + 0.04)
      gain2.gain.exponentialRampToValueAtTime(0.0005, now + dur * 0.9)
      osc2.connect(gain2)
      gain2.connect(ctx.destination)
      osc2.start(now)
      osc2.stop(now + dur)

      if (bassFreq) {
        const bass = ctx.createOscillator()
        const bGain = ctx.createGain()
        bass.type = 'sine'
        bass.frequency.setValueAtTime(bassFreq, now)
        bGain.gain.setValueAtTime(0.0001, now)
        bGain.gain.exponentialRampToValueAtTime(0.07, now + 0.08)
        bGain.gain.exponentialRampToValueAtTime(0.0008, now + 1.4)
        bass.connect(bGain)
        bGain.connect(ctx.destination)
        bass.start(now)
        bass.stop(now + 1.45)
      }
    }

    const scheduleNext = () => {
      if (!musicActiveRef.current) return
      const [freq, dur, bass] = MELODY[stepIdx]
      playNote(freq, dur, bass)
      stepIdx = (stepIdx + 1) % MELODY.length
      const pauseExtra = stepIdx === 0 ? 700 : 0
      musicTimerRef.current = setTimeout(scheduleNext, dur * 1000 + pauseExtra)
    }

    scheduleNext()
  }, [])

  const toggleMusic = () => {
    if (musicPlaying) stopBirthdayMusic()
    else startBirthdayMusic()
  }

  useEffect(() => {
    return () => {
      stopBirthdayMusic()
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => { })
      }
    }
  }, [stopBirthdayMusic])

  const confettiPieces = useMemo(
    () =>
      Array.from({ length: 44 }, (_, i) => ({
        id: `${burstKey}-${i}`,
        left: `${(i * 2.3 + (i % 5) * 3) % 100}%`,
        delay: (i % 10) * 0.14,
        duration: 3.2 + (i % 5) * 0.6,
        size: 7 + (i % 4) * 3,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        rotate: (i % 2 === 0 ? 1 : -1) * (180 + (i % 4) * 90),
        isCircle: i % 3 === 0
      })),
    [burstKey]
  )

  const loadTodaysBirthdays = useCallback(async () => {
    if (typeof window === 'undefined') return

    const params = new URLSearchParams(window.location.search)
    if (params.get('previewBirthday') === '1') {
      setBirthdayPeople([
        {
          _id: 'ceo-abhinav',
          first_name: 'Abhinav',
          last_name: 'Awal',
          designation: 'Co-Founder & MD',
          image: '/images/ceo-birthday/photo-8.jpg',
          isSelf: false
        }
      ])
      setOpen(true)
      return
    }

    if (!API) return
    try {
      const token = localStorage.getItem('token') || ''
      const user = JSON.parse(localStorage.getItem('user') || '{}')
      const companyId = user?.company_id || ''
      const headers = {
        Authorization: `Bearer ${token} ${companyId}`.trim(),
        'Content-Type': 'application/json'
      }

      const [selfRes, upcomingRes] = await Promise.all([
        userId ? fetch(`${API}/employees/get/${userId}`, { headers }).catch(() => null) : Promise.resolve(null),
        token
          ? fetch(`${API}/employees/upcoming-birthdays?days=30`, { headers }).catch(() => null)
          : Promise.resolve(null)
      ])

      const found: BirthdayPerson[] = []
      const seenIds = new Set<string>()

      if (selfRes?.ok) {
        const selfData = await selfRes.json().catch(() => null)
        if (selfData && isBirthdayToday(selfData.dob)) {
          const id = String(selfData._id || userId)
          seenIds.add(id)
          found.push({
            _id: id,
            first_name: selfData.first_name || 'Abhinav',
            last_name: selfData.last_name || '',
            dob: selfData.dob,
            image: selfData.image,
            designation: selfData.designation_id?.title || selfData.designation || '',
            isSelf: true
          })
        }
      }

      if (upcomingRes?.ok) {
        const upData = await upcomingRes.json().catch(() => [])
        const list = Array.isArray(upData) ? upData : upData?.employees || upData?.data || []
        list.forEach((emp: any) => {
          if (!emp || !isBirthdayToday(emp.dob)) return
          const id = String(emp._id || emp.id || '')
          if (!id || seenIds.has(id)) return
          seenIds.add(id)
          found.push({
            _id: id,
            first_name: emp.first_name || 'Team Member',
            last_name: emp.last_name || '',
            dob: emp.dob,
            image: emp.image,
            designation: emp.designation_id?.title || emp.designation || '',
            isSelf: id === String(userId || '')
          })
        })
      }

      const nowCheck = new Date()
      const isDec1 = nowCheck.getMonth() === 11 && nowCheck.getDate() === 1
      if (isDec1 && !found.some(p => /abhinav|awal/i.test(`${p.first_name} ${p.last_name || ''}`))) {
        found.unshift({
          _id: 'ceo-abhinav',
          first_name: 'Abhinav',
          last_name: 'Awal',
          designation: 'Co-Founder & MD',
          image: '/images/ceo-birthday/photo-8.jpg',
          isSelf: false
        })
      }

      if (found.length > 0) {
        setBirthdayPeople(found)
        setActiveIndex(0)
        setOpen(true)
      }
    } catch (err) {
      console.error('Birthday celebration check failed:', err)
    }
  }, [userId])

  useEffect(() => {
    loadTodaysBirthdays()
  }, [loadTodaysBirthdays])

  useEffect(() => {
    if (!open || !isPlaying) return
    const timer = setInterval(() => {
      setPhotoIndex(prev => (prev + 1) % ALL_REEL_PHOTOS.length)
    }, 3400)
    return () => clearInterval(timer)
  }, [open, isPlaying])

  const handleClose = () => {
    stopBirthdayMusic()
    setOpen(false)
    setDismissed(true)
  }

  const triggerCelebrate = () => {
    setBurstKey(k => k + 1)
    setCheerCount(c => c + 1)
  }

  const handleWah = (idx: 0 | 1 | 2) => {
    setWahCounts(prev => {
      const next: [number, number, number] = [...prev] as [number, number, number]
      next[idx] += 1
      return next
    })
    setBurstKey(k => k + 1)
  }

  const SURPRISE_CARDS = [
    { emoji: '🥂', title: 'Grand Year Unlocked!', text: 'Here’s to 365 days of big wins, bold moves, and unforgettable memories!' },
    { emoji: '🎂', title: 'Official Team Order!', text: 'Zero stress today — 100% celebration, extra cake, and good vibes only!' },
    { emoji: '🚀', title: 'Next-Level Milestones!', text: 'May every goal you set this year turn into a blockbuster success story!' },
    { emoji: '👑', title: 'Co-Founder & MD Aura!', text: 'Your calm, clarity & energy keep the whole team inspired every single day!' }
  ]

  const handleOpenSurprise = () => {
    setSurpriseIndex(prev => (prev === null ? 0 : (prev + 1) % SURPRISE_CARDS.length))
    setBurstKey(k => k + 1)
  }

  if (birthdayPeople.length === 0) return null

  const activePerson = birthdayPeople[activeIndex] || birthdayPeople[0]
  const rawFullName = `${activePerson.first_name} ${activePerson.last_name || ''}`.trim()
  const now = new Date()
  const isDecFirst = now.getMonth() === 11 && now.getDate() === 1
  const isAbhinav =
    isDecFirst ||
    /abhinav|awal/i.test(rawFullName) ||
    /ceo|founder|chief|director|md|president|owner|managing/i.test(activePerson.designation || '')

  const displayName = isAbhinav && !/abhinav/i.test(rawFullName) ? 'Abhinav Awal' : rawFullName
  const activePhoto = ALL_REEL_PHOTOS[photoIndex] || ALL_REEL_PHOTOS[0]

  return (
    <>
      <AnimatePresence>
        {open && (
          <Dialog
            open={open}
            onClose={handleClose}
            fullScreen
            PaperProps={{
              sx: {
                background:
                  'radial-gradient(circle at 12% 12%, rgba(236, 72, 153, 0.2) 0%, transparent 40%), radial-gradient(circle at 88% 18%, rgba(251, 191, 36, 0.2) 0%, transparent 40%), radial-gradient(circle at 50% 85%, rgba(56, 189, 248, 0.12) 0%, transparent 48%), linear-gradient(145deg, #060919 0%, #140d36 50%, #240a4d 84%, #090e1c 100%)',
                color: '#ffffff',
                overflowY: 'auto',
                overflowX: 'hidden',
                position: 'relative'
              }
            }}
          >
            {/* Animated Falling Confetti */}
            <Box
              sx={{
                position: 'fixed',
                inset: 0,
                pointerEvents: 'none',
                overflow: 'hidden',
                zIndex: 1
              }}
            >
              {confettiPieces.map(piece => (
                <motion.div
                  key={piece.id}
                  initial={{ y: -30, opacity: 1, rotate: 0 }}
                  animate={{
                    y: '110vh',
                    opacity: [1, 1, 0.2],
                    rotate: piece.rotate
                  }}
                  transition={{
                    duration: piece.duration,
                    delay: piece.delay,
                    repeat: Infinity,
                    ease: 'linear'
                  }}
                  style={{
                    position: 'absolute',
                    left: piece.left,
                    top: -20,
                    width: piece.size,
                    height: piece.isCircle ? piece.size : piece.size * 0.55,
                    borderRadius: piece.isCircle ? '50%' : '2px',
                    backgroundColor: piece.color,
                    boxShadow: `0 0 10px ${piece.color}88`
                  }}
                />
              ))}
            </Box>

            {/* Sticky Top Bar — ONLY place with Enter Dashboard */}
            <Box
              sx={{
                position: 'sticky',
                top: 0,
                zIndex: 20,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 1,
                px: { xs: 1.5, sm: 3, md: 5 },
                py: { xs: 1.1, sm: 1.5 },
                bgcolor: 'rgba(6, 9, 25, 0.86)',
                backdropFilter: 'blur(16px)',
                borderBottom: '1px solid rgba(251, 191, 36, 0.16)'
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.9, minWidth: 0 }}>
                <CrownIcon sx={{ color: '#fbbf24', fontSize: { xs: 19, sm: 22 }, flexShrink: 0 }} />
                <Typography
                  variant='subtitle2'
                  noWrap
                  sx={{
                    fontWeight: 900,
                    letterSpacing: { xs: 0.5, sm: 1.2 },
                    fontSize: { xs: '0.72rem', sm: '0.875rem' },
                    color: '#fde68a'
                  }}
                >
                  {isAbhinav ? (
                    <>
                      <Box component='span' sx={{ display: { xs: 'inline', md: 'none' } }}>
                        ABHINAV SIR • BIRTHDAY
                      </Box>
                      <Box component='span' sx={{ display: { xs: 'none', md: 'inline' } }}>
                        ABHINAV AWAL • CO-FOUNDER &amp; MD BIRTHDAY EDITION
                      </Box>
                    </>
                  ) : (
                    'BIRTHDAY CELEBRATION'
                  )}
                </Typography>
              </Box>

              <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 0.8, sm: 1.2 }, flexShrink: 0 }}>
                <Button
                  size='small'
                  onClick={toggleMusic}
                  startIcon={musicPlaying ? <MusicNoteIcon fontSize='small' /> : <VolumeOffIcon fontSize='small' />}
                  sx={{
                    borderRadius: '999px',
                    minWidth: 'auto',
                    px: { xs: 1.3, sm: 2 },
                    py: 0.6,
                    fontSize: { xs: '0.72rem', sm: '0.8rem' },
                    textTransform: 'none',
                    fontWeight: 700,
                    color: musicPlaying ? '#fde68a' : '#e2e8f0',
                    bgcolor: musicPlaying ? 'rgba(251, 191, 36, 0.16)' : 'rgba(255,255,255,0.08)',
                    border: `1px solid ${musicPlaying ? 'rgba(251, 191, 36, 0.45)' : 'rgba(255,255,255,0.18)'}`,
                    '&:hover': { bgcolor: 'rgba(251, 191, 36, 0.24)' }
                  }}
                >
                  <Box component='span' sx={{ display: { xs: 'none', sm: 'inline' } }}>
                    {musicPlaying ? 'Playing Birthday Tune 🎶' : 'Play Birthday Music 🎵'}
                  </Box>
                  <Box component='span' sx={{ display: { xs: 'inline', sm: 'none' } }}>
                    {musicPlaying ? 'Playing' : 'Music'}
                  </Box>
                </Button>
                <Button
                  size='small'
                  variant='contained'
                  onClick={handleClose}
                  endIcon={<ArrowForwardIcon sx={{ fontSize: { xs: 15, sm: 18 } }} />}
                  sx={{
                    borderRadius: '999px',
                    px: { xs: 1.6, sm: 2.4 },
                    py: 0.65,
                    fontSize: { xs: '0.74rem', sm: '0.82rem' },
                    textTransform: 'none',
                    fontWeight: 800,
                    color: '#0f172a',
                    background: 'linear-gradient(135deg, #fde047 0%, #f59e0b 100%)',
                    boxShadow: '0 6px 20px rgba(245, 158, 11, 0.35)',
                    '&:hover': { background: 'linear-gradient(135deg, #fef08a 0%, #fbbf24 100%)' }
                  }}
                >
                  <Box component='span' sx={{ display: { xs: 'none', sm: 'inline' } }}>
                    Enter Dashboard
                  </Box>
                  <Box component='span' sx={{ display: { xs: 'inline', sm: 'none' } }}>
                    Dashboard
                  </Box>
                </Button>
                <IconButton
                  onClick={handleClose}
                  aria-label='Close birthday celebration'
                  sx={{
                    color: '#ffffff',
                    bgcolor: 'rgba(255,255,255,0.08)',
                    border: '1px solid rgba(255,255,255,0.18)',
                    '&:hover': { bgcolor: 'rgba(255,255,255,0.2)' }
                  }}
                >
                  <CloseIcon fontSize='small' />
                </IconButton>
              </Box>
            </Box>

            {/* Full-Page Editorial Story */}
            <Box
              sx={{
                position: 'relative',
                zIndex: 2,
                maxWidth: 1160,
                width: '100%',
                mx: 'auto',
                px: { xs: 1.5, sm: 3, md: 5 },
                py: { xs: 2.2, sm: 3.5, md: 5 },
                display: 'flex',
                flexDirection: 'column',
                gap: { xs: 3, md: 5 }
              }}
            >
              {/* 1. ROYAL HERO + VELVET-FRAMED SPOTLIGHT */}
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
                <Box
                  sx={{
                    borderRadius: '30px',
                    p: { xs: 3, sm: 4.5 },
                    background:
                      'linear-gradient(145deg, rgba(15, 23, 42, 0.76) 0%, rgba(30, 27, 75, 0.64) 100%)',
                    backdropFilter: 'blur(26px)',
                    border: '1px solid rgba(251, 191, 36, 0.3)',
                    boxShadow: '0 32px 90px rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(255,255,255,0.1)',
                    display: 'grid',
                    gridTemplateColumns: isAbhinav ? { xs: '1fr', md: '1.08fr 0.92fr' } : '1fr',
                    gap: { xs: 3.5, md: 5 },
                    alignItems: 'center'
                  }}
                >
                  <Box sx={{ textAlign: isAbhinav ? { xs: 'center', md: 'left' } : 'center' }}>
                    <Box
                      sx={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        justifyContent: isAbhinav ? { xs: 'center', md: 'flex-start' } : 'center',
                        gap: 1,
                        mb: 2.5
                      }}
                    >
                      <Chip
                        icon={<AutoAwesomeIcon sx={{ color: '#fbbf24 !important', fontSize: 16 }} />}
                        label={isAbhinav ? 'THE VISIONARY LEADER 👑' : "TODAY'S BIRTHDAY STAR"}
                        sx={{
                          fontWeight: 900,
                          letterSpacing: 0.9,
                          fontSize: '0.72rem',
                          color: '#fef08a',
                          bgcolor: 'rgba(251, 191, 36, 0.16)',
                          border: '1px solid rgba(251, 191, 36, 0.45)'
                        }}
                      />
                      {isAbhinav && (
                        <Chip
                          icon={<WhatshotIcon sx={{ color: '#fb7185 !important', fontSize: 16 }} />}
                          label='AURA LEVEL: 1000% ✨'
                          sx={{
                            fontWeight: 900,
                            fontSize: '0.72rem',
                            color: '#fecdd3',
                            bgcolor: 'rgba(244, 63, 94, 0.18)',
                            border: '1px solid rgba(244, 63, 94, 0.4)'
                          }}
                        />
                      )}
                    </Box>

                    <Box
                      sx={{
                        display: 'flex',
                        flexDirection: { xs: 'column', sm: 'row' },
                        alignItems: 'center',
                        justifyContent: isAbhinav ? { xs: 'center', md: 'flex-start' } : 'center',
                        gap: 2.5,
                        mb: 2.5
                      }}
                    >
                      <Box sx={{ position: 'relative', display: 'inline-flex', flexShrink: 0 }}>
                        <motion.div
                          animate={{ scale: [1, 1.04, 1] }}
                          transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
                        >
                          <Box
                            sx={{
                              p: '5px',
                              borderRadius: '50%',
                              background: 'linear-gradient(135deg, #fbbf24, #f472b6, #38bdf8)',
                              boxShadow: '0 0 42px rgba(251, 191, 36, 0.45)'
                            }}
                          >
                            <Avatar
                              src={activePerson.image || (isAbhinav ? '/images/ceo-birthday/photo-8.jpg' : undefined)}
                              sx={{
                                width: 110,
                                height: 110,
                                fontSize: '2.2rem',
                                fontWeight: 800,
                                bgcolor: '#1e1b4b',
                                color: '#fde047',
                                border: '4px solid #0f172a'
                              }}
                            >
                              {getInitials(activePerson.first_name, activePerson.last_name)}
                            </Avatar>
                          </Box>
                        </motion.div>
                        <Box
                          sx={{
                            position: 'absolute',
                            bottom: 0,
                            right: 0,
                            width: 36,
                            height: 36,
                            borderRadius: '50%',
                            background: 'linear-gradient(135deg, #f59e0b, #ec4899)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            border: '3px solid #0f172a'
                          }}
                        >
                          <CakeIcon sx={{ color: '#fff', fontSize: 18 }} />
                        </Box>
                      </Box>

                      <Box>
                        <Typography
                          variant='h2'
                          sx={{
                            fontWeight: 900,
                            letterSpacing: -0.8,
                            lineHeight: 1.12,
                            fontSize: { xs: '2rem', sm: '2.75rem' },
                            background: 'linear-gradient(90deg, #ffffff 0%, #fde68a 52%, #f9a8d4 100%)',
                            WebkitBackgroundClip: 'text',
                            WebkitTextFillColor: 'transparent'
                          }}
                        >
                          Happy Birthday,
                          <br />
                          {isAbhinav ? 'Abhinav Sir!' : `${displayName} Sir!`}
                        </Typography>
                        <Typography variant='subtitle1' sx={{ color: '#93c5fd', fontWeight: 800, mt: 0.6 }}>
                          {activePerson.designation || (isAbhinav ? 'Co-Founder & MD' : '')}
                        </Typography>
                      </Box>
                    </Box>

                    <Typography
                      variant='body1'
                      sx={{
                        color: '#e2e8f0',
                        lineHeight: 1.8,
                        fontSize: { xs: '0.96rem', sm: '1.06rem' },
                        mb: 3
                      }}
                    >
                      {isAbhinav
                        ? 'Some leaders build companies; rare ones build belief, courage, and a family people love showing up for. Today we celebrate the vision, warmth, and unmistakable presence of Abhinav Awal Sir! 👑🎂'
                        : `The entire team wishes ${displayName} a phenomenal birthday filled with happiness, great health, and continued success!`}
                    </Typography>

                    {birthdayPeople.length > 1 && (
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2.5 }}>
                        {birthdayPeople.map((p, idx) => (
                          <Chip
                            key={p._id}
                            label={`${p.first_name} ${p.last_name || ''}`.trim()}
                            onClick={() => setActiveIndex(idx)}
                            sx={{
                              cursor: 'pointer',
                              fontWeight: 700,
                              bgcolor: idx === activeIndex ? '#fbbf24' : 'rgba(255,255,255,0.1)',
                              color: idx === activeIndex ? '#0f172a' : '#ffffff'
                            }}
                          />
                        ))}
                      </Box>
                    )}

                    <Button
                      variant='outlined'
                      onClick={triggerCelebrate}
                      startIcon={<CelebrationIcon />}
                      sx={{
                        borderRadius: '14px',
                        px: 2.8,
                        py: 1.15,
                        textTransform: 'none',
                        fontWeight: 800,
                        color: '#fde68a',
                        borderColor: 'rgba(251, 191, 36, 0.5)',
                        bgcolor: 'rgba(251, 191, 36, 0.1)',
                        '&:hover': { borderColor: '#fbbf24', bgcolor: 'rgba(251, 191, 36, 0.22)' }
                      }}
                    >
                      Send Birthday Confetti {cheerCount > 0 ? `(${cheerCount})` : '🎉'}
                    </Button>
                  </Box>

                  {/* Right: Double-Gold Framed Spotlight Portrait */}
                  {isAbhinav && (
                    <Box
                      sx={{
                        p: '10px',
                        borderRadius: '24px',
                        background: 'linear-gradient(135deg, rgba(251,191,36,0.35), rgba(244,114,182,0.22))',
                        boxShadow: '0 24px 55px rgba(0, 0, 0, 0.5)'
                      }}
                    >
                      <Box
                        sx={{
                          borderRadius: '18px',
                          p: 1.6,
                          bgcolor: '#080c1f',
                          border: '1px solid rgba(255,255,255,0.12)'
                        }}
                      >
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.2 }}>
                          <Typography variant='caption' sx={{ fontWeight: 800, color: '#fde68a', letterSpacing: 0.8 }}>
                            SPOTLIGHT • {photoIndex + 1}/{ALL_REEL_PHOTOS.length}
                          </Typography>

                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <IconButton
                              size='small'
                              onClick={() => setIsPlaying(p => !p)}
                              sx={{ color: '#fff', bgcolor: 'rgba(255,255,255,0.08)' }}
                            >
                              {isPlaying ? <PauseIcon fontSize='small' /> : <PlayArrowIcon fontSize='small' />}
                            </IconButton>
                            <IconButton
                              size='small'
                              onClick={() =>
                                setPhotoIndex(p => (p - 1 + ALL_REEL_PHOTOS.length) % ALL_REEL_PHOTOS.length)
                              }
                              sx={{ color: '#fff', bgcolor: 'rgba(255,255,255,0.08)' }}
                            >
                              <ChevronLeftIcon fontSize='small' />
                            </IconButton>
                            <IconButton
                              size='small'
                              onClick={() => setPhotoIndex(p => (p + 1) % ALL_REEL_PHOTOS.length)}
                              sx={{ color: '#fff', bgcolor: 'rgba(255,255,255,0.08)' }}
                            >
                              <ChevronRightIcon fontSize='small' />
                            </IconButton>
                          </Box>
                        </Box>

                        <Box
                          onTouchStart={e => {
                            touchStartXRef.current = e.touches[0]?.clientX ?? null
                          }}
                          onTouchEnd={e => {
                            if (touchStartXRef.current === null) return
                            const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current
                            const diff = touchStartXRef.current - endX
                            if (Math.abs(diff) > 35) {
                              setIsPlaying(false)
                              if (diff > 0) {
                                setPhotoIndex(p => (p + 1) % ALL_REEL_PHOTOS.length)
                              } else {
                                setPhotoIndex(p => (p - 1 + ALL_REEL_PHOTOS.length) % ALL_REEL_PHOTOS.length)
                              }
                            }
                            touchStartXRef.current = null
                          }}
                          sx={{
                            position: 'relative',
                            width: '100%',
                            height: { xs: 280, sm: 350 },
                            borderRadius: '14px',
                            overflow: 'hidden',
                            bgcolor: '#050814',
                            border: '1px solid rgba(251, 191, 36, 0.22)'
                          }}
                        >
                          <AnimatePresence mode='wait'>
                            <motion.img
                              key={activePhoto.src}
                              src={activePhoto.src}
                              alt={activePhoto.caption}
                              initial={{ opacity: 0, scale: 1.04 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0 }}
                              transition={{ duration: 0.5 }}
                              style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
                            />
                          </AnimatePresence>

                          <Box
                            sx={{
                              position: 'absolute',
                              bottom: 0,
                              left: 0,
                              right: 0,
                              p: 1.6,
                              background: 'linear-gradient(to top, rgba(5,8,20,0.95) 0%, transparent 100%)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 1
                            }}
                          >
                            <Typography variant='body2' sx={{ fontWeight: 700, color: '#ffffff' }}>
                              {activePhoto.caption}
                            </Typography>
                            <Chip
                              size='small'
                              label={activePhoto.tag}
                              sx={{ height: 22, fontSize: '0.68rem', fontWeight: 800, color: '#0f172a', bgcolor: '#fde047' }}
                            />
                          </Box>
                        </Box>
                      </Box>
                    </Box>
                  )}
                </Box>
              </motion.div>

              {/* 2. EDITORIAL PULL-QUOTE #1 */}
              {isAbhinav && (
                <Box
                  sx={{
                    py: 3.5,
                    px: { xs: 2, md: 6 },
                    borderTop: '1px solid rgba(251, 191, 36, 0.28)',
                    borderBottom: '1px solid rgba(251, 191, 36, 0.28)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 2
                  }}
                >
                  <Box>
                    <Typography variant='caption' sx={{ fontWeight: 900, color: '#fbbf24', letterSpacing: 1.8 }}>
                      OFFICE KA SHER 🦁
                    </Typography>
                    <Typography
                      variant='h4'
                      sx={{
                        fontFamily: 'Georgia, "Times New Roman", serif',
                        fontWeight: 700,
                        fontStyle: 'italic',
                        color: '#ffffff',
                        mt: 0.6,
                        fontSize: { xs: '1.3rem', sm: '1.75rem' }
                      }}
                    >
                      “"Kaam mein raftaar, soch mein kamaal, swag bhi royal aur andaaz bemisaal — Abhinav Sir ke hai apne hi style! 👑🔥 👑🔥🎂"”
                    </Typography>
                  </Box>

                  {/* <Button
                    size='small'
                    onClick={() => handleWah(0)}
                    sx={{
                      borderRadius: '999px',
                      px: 2.4,
                      py: 0.8,
                      textTransform: 'none',
                      fontWeight: 800,
                      color: '#0f172a',
                      bgcolor: '#fde047',
                      '&:hover': { bgcolor: '#fef08a' }
                    }}
                  >
                    Wah Wah! 👏 ({wahCounts[0]})
                  </Button> */}
                </Box>
              )}

              {/* 2.5 VIP EDITORIAL TRIBUTE LETTER */}
              {isAbhinav && (
                <Box
                  sx={{
                    position: 'relative',
                    overflow: 'hidden',
                    borderRadius: '28px',
                    p: { xs: 3, md: 5 },
                    background:
                      'linear-gradient(135deg, rgba(251,191,36,0.12) 0%, rgba(15,23,42,0.82) 45%, rgba(236,72,153,0.1) 100%)',
                    border: '1px solid rgba(251, 191, 36, 0.32)',
                    boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45)'
                  }}
                >
                  <Box
                    sx={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 2,
                      mb: 3
                    }}
                  >
                    <Box>
                      <Typography variant='caption' sx={{ color: '#fbbf24', fontWeight: 900, letterSpacing: 2 }}>
                        THE UNOFFICIAL LEADER REPORT CARD 😄👑
                      </Typography>
                      <Typography
                        variant='h4'
                        sx={{
                          fontFamily: 'Georgia, "Times New Roman", serif',
                          fontWeight: 700,
                          color: '#ffffff',
                          mt: 0.4
                        }}
                      >
                        Vision, Grit &amp; Pure Grace! ✨
                      </Typography>
                    </Box>

                    {/* Gold Monogram Seal */}
                    <Box
                      sx={{
                        width: 56,
                        height: 56,
                        borderRadius: '50%',
                        background: 'linear-gradient(135deg, #fde047 0%, #d97706 100%)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: '0 0 28px rgba(251, 191, 36, 0.45)',
                        border: '2px solid rgba(255,255,255,0.5)'
                      }}
                    >
                      <Typography
                        sx={{
                          fontFamily: 'Georgia, "Times New Roman", serif',
                          fontWeight: 900,
                          fontSize: '1.15rem',
                          color: '#0f172a',
                          letterSpacing: 1
                        }}
                      >
                        AA
                      </Typography>
                    </Box>
                  </Box>

                  <Box
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
                      gap: 2.5
                    }}
                  >
                    {[
                      {
                        label: 'THE "2-MINUTE" MEETING 🎙️',
                        text: '“Sir ka ‘bas 2 minute ki call hai’ kab 45 minute ka Masterclass ban jaata hai, kisi ko nahi pata — par har baar dimaag ki batti zaroor jal jaati hai!”'
                      },
                      {
                        label: 'FLOOR KA REAL SWAG 😎',
                        text: '“Cabin se bahar aate hi sab aise screen ghoorte hain jaise NASA ka rocket launch kar rahe ho — par dil se sabse zyada pyaar aur respect bhi Sir ke liye hi hai!”'
                      },
                      {
                        label: 'AAJ KA SPECIAL RULE 🎂😜',
                        text: '“Saal bhar targets aap dete ho, par aaj humara order hai: zero stress, extra cake, aur party bilkul non-stop! Happy Birthday Abhinav Sir!”'
                      }
                    ].map(card => (
                      <Box
                        key={card.label}
                        sx={{
                          p: 2.5,
                          borderRadius: '18px',
                          bgcolor: 'rgba(255, 255, 255, 0.05)',
                          border: '1px solid rgba(255, 255, 255, 0.12)',
                          transition: 'transform 0.2s ease, border-color 0.2s ease',
                          '&:hover': {
                            transform: 'translateY(-3px)',
                            borderColor: 'rgba(251, 191, 36, 0.45)'
                          }
                        }}
                      >
                        <Typography
                          variant='caption'
                          sx={{ color: '#fde68a', fontWeight: 900, letterSpacing: 1.2, display: 'block', mb: 1 }}
                        >
                          {card.label}
                        </Typography>
                        <Typography
                          variant='body1'
                          sx={{
                            fontFamily: 'Georgia, "Times New Roman", serif',
                            fontStyle: 'italic',
                            color: '#f1f5f9',
                            lineHeight: 1.7,
                            fontSize: '0.98rem'
                          }}
                        >
                          {card.text}
                        </Typography>
                      </Box>
                    ))}
                  </Box>

                  {/* Fun Superlative Badges */}
                  <Box
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
                      gap: 1.5,
                      mt: 2.5
                    }}
                  >
                    {[
                      { icon: '⚡', title: 'Fastest Brain', sub: 'Idea se pehle execution ready!' },
                      { icon: '🧊', title: 'Zero-Panic Captain', sub: 'Tension? Wo kya hota hai?' },
                      { icon: '🎯', title: 'Target Crusher', sub: 'Naam hi kaafi hai!' },
                      { icon: '🥳', title: 'Party Sponsor', sub: 'Aaj treat Sir ki taraf se!' }
                    ].map(badge => (
                      <Box
                        key={badge.title}
                        sx={{
                          px: 2,
                          py: 1.4,
                          borderRadius: '14px',
                          bgcolor: 'rgba(251, 191, 36, 0.08)',
                          border: '1px solid rgba(251, 191, 36, 0.22)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 1.2
                        }}
                      >
                        <Typography sx={{ fontSize: '1.4rem' }}>{badge.icon}</Typography>
                        <Box>
                          <Typography variant='caption' sx={{ color: '#fde68a', fontWeight: 800, display: 'block' }}>
                            {badge.title}
                          </Typography>
                          <Typography variant='caption' sx={{ color: '#cbd5e1', fontSize: '0.7rem' }}>
                            {badge.sub}
                          </Typography>
                        </Box>
                      </Box>
                    ))}
                  </Box>
                </Box>
              )}

              {/* 3. CHILDHOOD MUSEUM POLAROID FRAME */}
              {isAbhinav && (
                <Box
                  sx={{
                    borderRadius: '30px',
                    p: { xs: 2.5, md: 4.5 },
                    background:
                      'radial-gradient(circle at 50% 0%, rgba(251, 191, 36, 0.14) 0%, rgba(15, 23, 42, 0.72) 65%)',
                    border: '1px solid rgba(251, 191, 36, 0.26)',
                    boxShadow: 'inset 0 0 60px rgba(0, 0, 0, 0.45)'
                  }}
                >
                  <Box sx={{ textAlign: 'center', mb: 4 }}>
                    <Chip
                      label='BACHPAN KI YAADEIN • POLAROID ARCHIVE'
                      size='small'
                      sx={{
                        mb: 1.2,
                        fontWeight: 800,
                        letterSpacing: 1.2,
                        color: '#fde68a',
                        bgcolor: 'rgba(251, 191, 36, 0.14)',
                        border: '1px solid rgba(251, 191, 36, 0.38)'
                      }}
                    />
                    <Typography variant='h4' sx={{ fontWeight: 900, color: '#ffffff' }}>
                      Cute Se Legend Tak Ka Safar 🍼👑
                    </Typography>
                  </Box>

                  <Box
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: {
                        xs: 'repeat(2, 1fr)',
                        sm: 'repeat(3, 1fr)',
                        md: 'repeat(6, 1fr)'
                      },
                      gap: { xs: 1.5, sm: 2.5 }
                    }}
                  >
                    {CHILDHOOD_PHOTOS.map((item, idx) => (
                      <motion.div
                        key={item.src}
                        whileHover={{ scale: 1.08, rotate: 0, zIndex: 5 }}
                        transition={{ type: 'spring', stiffness: 280, damping: 18 }}
                        onClick={() => {
                          setPhotoIndex(LEADERSHIP_PHOTOS.length + idx)
                          setIsPlaying(false)
                        }}
                        style={{ cursor: 'pointer', position: 'relative' }}
                      >
                        <Box
                          sx={{
                            position: 'relative',
                            bgcolor: '#fcfaf5',
                            p: { xs: '7px 7px 12px 7px', sm: '10px 10px 18px 10px' },
                            borderRadius: '6px',
                            boxShadow: '0 18px 36px rgba(0, 0, 0, 0.55)',
                            transform: `rotate(${item.tilt})`,
                            border: '1px solid rgba(0,0,0,0.08)',
                            '&:hover': {
                              boxShadow: '0 24px 48px rgba(251, 191, 36, 0.35)'
                            }
                          }}
                        >
                          {/* Golden Pin Accent */}
                          <Box
                            sx={{
                              position: 'absolute',
                              top: -6,
                              left: '50%',
                              transform: 'translateX(-50%)',
                              width: 12,
                              height: 12,
                              borderRadius: '50%',
                              background: 'radial-gradient(circle at 30% 30%, #fef08a, #d97706)',
                              boxShadow: '0 2px 5px rgba(0,0,0,0.45)'
                            }}
                          />
                          <Box
                            sx={{
                              width: '100%',
                              height: { xs: 126, sm: 162 },
                              borderRadius: '3px',
                              overflow: 'hidden',
                              bgcolor: '#e2e8f0',
                              mb: { xs: 0.7, sm: 1.1 }
                            }}
                          >
                            <img
                              src={item.src}
                              alt={item.caption}
                              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                            />
                          </Box>
                          <Typography
                            variant='caption'
                            sx={{
                              display: 'block',
                              textAlign: 'center',
                              color: '#1e293b',
                              fontWeight: 800,
                              fontSize: { xs: '0.67rem', sm: '0.73rem' },
                              lineHeight: 1.3
                            }}
                          >
                            {item.caption}
                          </Typography>
                        </Box>
                      </motion.div>
                    ))}
                  </Box>
                </Box>
              )}

              {/* 4. EDITORIAL PULL-QUOTE #2 */}
              {isAbhinav && (
                <Box
                  sx={{
                    py: 3,
                    px: { xs: 2, md: 6 },
                    borderTop: '1px solid rgba(147, 197, 253, 0.28)',
                    borderBottom: '1px solid rgba(147, 197, 253, 0.28)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 2
                  }}
                >
                  <Box>
                    {/* <Typography variant='caption' sx={{ fontWeight: 900, color: '#93c5fd', letterSpacing: 1.5 }}>
                      SIMPLE & STRONG 💪✨
                    </Typography> */}
                    <Typography
                      variant='h4'
                      sx={{
                        fontWeight: 800,
                        fontStyle: 'italic',
                        color: '#ffffff',
                        mt: 0.5,
                        fontSize: { xs: '1.25rem', sm: '1.65rem' }
                      }}
                    >
                      “Andaaz hai simple, soch kamaal — Har situation mein strong Abhinav Sir!”
                    </Typography>
                  </Box>

                  {/* <Button
                    size='small'
                    onClick={() => handleWah(1)}
                    sx={{
                      borderRadius: '999px',
                      px: 2.4,
                      py: 0.8,
                      textTransform: 'none',
                      fontWeight: 800,
                      color: '#0f172a',
                      bgcolor: '#93c5fd',
                      '&:hover': { bgcolor: '#bfdbfe' }
                    }}
                  >
                    Wah Wah! 👏 ({wahCounts[1]})
                  </Button> */}
                </Box>
              )}

              {/* 5. MAGAZINE BENTO GALLERY — BROTHERHOOD & LEADERSHIP */}
              {isAbhinav && (
                <Box
                  sx={{
                    borderRadius: '30px',
                    p: { xs: 2.5, md: 4 },
                    background: 'rgba(15, 23, 42, 0.6)',
                    border: '1px solid rgba(255,255,255,0.14)'
                  }}
                >
                  <Box sx={{ mb: 3 }}>
                    <Typography variant='h5' sx={{ fontWeight: 900, color: '#fff' }}>
                      Brotherhood, Swag & Leadership Frame 💼🔥
                    </Typography>
                    <Typography variant='caption' sx={{ color: '#cbd5e1' }}>
                      Click any framed portrait to view it in the Spotlight Reel above
                    </Typography>
                  </Box>

                  <Box
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: {
                        xs: 'repeat(2, 1fr)',
                        sm: 'repeat(2, 1fr)',
                        md: 'repeat(4, 1fr)'
                      },
                      gridAutoRows: { xs: '175px', sm: '220px', md: '250px' },
                      gap: { xs: 1.4, sm: 2 }
                    }}
                  >
                    {LEADERSHIP_PHOTOS.map((item, idx) => (
                      <Box
                        key={item.src}
                        onClick={() => {
                          setPhotoIndex(idx)
                          setIsPlaying(false)
                        }}
                        sx={{
                          gridColumn: item.featured ? { xs: 'span 2', md: 'span 2' } : 'span 1',
                          gridRow: item.featured ? { xs: 'span 2', md: 'span 2' } : 'span 1',
                          p: '6px',
                          borderRadius: '20px',
                          background:
                            idx === photoIndex
                              ? 'linear-gradient(135deg, #fbbf24, #f472b6)'
                              : 'linear-gradient(135deg, rgba(251,191,36,0.28), rgba(255,255,255,0.08))',
                          cursor: 'pointer',
                          transition: 'transform 0.25s ease',
                          '&:hover': { transform: 'translateY(-4px)' }
                        }}
                      >
                        <Box
                          sx={{
                            position: 'relative',
                            width: '100%',
                            height: '100%',
                            borderRadius: '15px',
                            overflow: 'hidden',
                            bgcolor: '#070b1e'
                          }}
                        >
                          <img
                            src={item.src}
                            alt={item.caption}
                            style={{
                              width: '100%',
                              height: '100%',
                              objectFit: 'cover',
                              objectPosition: item.pos || 'center center',
                              display: 'block'
                            }}
                          />
                          <Box
                            sx={{
                              position: 'absolute',
                              inset: 0,
                              background: 'linear-gradient(to top, rgba(6,9,25,0.92) 0%, transparent 55%)',
                              display: 'flex',
                              flexDirection: 'column',
                              justifyContent: 'flex-end',
                              p: 1.8
                            }}
                          >
                            <Chip
                              size='small'
                              label={item.tag}
                              sx={{
                                alignSelf: 'flex-start',
                                mb: 0.6,
                                height: 20,
                                fontSize: '0.65rem',
                                fontWeight: 800,
                                bgcolor: '#fde047',
                                color: '#0f172a'
                              }}
                            />
                            <Typography variant='body2' sx={{ color: '#fff', fontWeight: 700 }}>
                              {item.caption}
                            </Typography>
                          </Box>
                        </Box>
                      </Box>
                    ))}
                  </Box>
                </Box>
              )}

              {/* 6. CREAM PARCHMENT LETTER + INTERACTIVE 5-CANDLE CAKE */}
              {isAbhinav && (
                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: { xs: '1fr', md: '1.15fr 0.85fr' },
                    gap: 3.5,
                    alignItems: 'stretch'
                  }}
                >
                  {/* Cream Parchment Letter */}
                  <Box
                    sx={{
                      position: 'relative',
                      bgcolor: '#FBF6EC',
                      color: '#2A2140',
                      borderRadius: '6px',
                      p: { xs: 3, sm: 4.5 },
                      boxShadow: '0 28px 65px rgba(0, 0, 0, 0.55)'
                    }}
                  >
                    {/* Washi Tape Accent */}
                    <Box
                      sx={{
                        position: 'absolute',
                        top: -12,
                        left: 34,
                        width: 78,
                        height: 24,
                        bgcolor: 'rgba(157, 143, 199, 0.78)',
                        transform: 'rotate(-4deg)',
                        borderRadius: '2px'
                      }}
                    />

                    <Typography
                      variant='h5'
                      sx={{
                        fontFamily: 'Georgia, "Times New Roman", serif',
                        fontStyle: 'italic',
                        fontWeight: 700,
                        color: '#241751',
                        mb: 2
                      }}
                    >
                      Dear Abhinav Sir,
                    </Typography>

                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.6 }}>
                      {[
                        'Happy Birthday to the leader who makes every ordinary workday feel like a mission worth winning.',
                        'From your legendary “2-minute calls” to the effortless calm you bring in the middle of big deadlines — you’ve built more than a company; you’ve built a team that genuinely looks up to you.',
                        'Today isn’t about targets, trackers, or standups. It’s about celebrating you, your journey from that cute kid on the tricycle to the unstoppable Co-Founder & MD leading from the front.',
                        'May this year bring you louder laughs, bolder milestones, great health, and endless reasons to smile.'
                      ].map((para, i) => (
                        <Typography
                          key={i}
                          variant='body1'
                          sx={{
                            fontFamily: 'Georgia, "Times New Roman", serif',
                            color: '#2A2140',
                            lineHeight: 1.75,
                            fontSize: '0.98rem'
                          }}
                        >
                          {para}
                        </Typography>
                      ))}
                    </Box>

                    <Typography
                      variant='h6'
                      sx={{
                        fontFamily: 'Georgia, "Times New Roman", serif',
                        fontStyle: 'italic',
                        fontWeight: 800,
                        color: '#4c1d95',
                        mt: 2.5
                      }}
                    >
                      — With respect, admiration &amp; warmest wishes, Your IT Team 💻💛
                    </Typography>
                  </Box>

                  {/* Interactive Birthday Surprise Box */}
                  <Box
                    sx={{
                      borderRadius: '26px',
                      p: { xs: 3, sm: 4 },
                      background:
                        'linear-gradient(145deg, rgba(251,191,36,0.14) 0%, rgba(15,23,42,0.88) 100%)',
                      border: '1px solid rgba(251, 191, 36, 0.32)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      textAlign: 'center',
                      gap: 2
                    }}
                  >
                    <Typography variant='caption' sx={{ color: '#fde68a', fontWeight: 900, letterSpacing: 1.5 }}>
                      ONE MORE SURPRISE
                    </Typography>
                    <Typography
                      variant='h4'
                      sx={{ fontFamily: 'Georgia, "Times New Roman", serif', fontWeight: 700, color: '#fff' }}
                    >
                      Tap to Celebrate 🎉
                    </Typography>

                    <motion.div
                      whileHover={{ scale: 1.06 }}
                      whileTap={{ scale: 0.94 }}
                      onClick={handleOpenSurprise}
                      style={{ cursor: 'pointer', marginTop: 8, marginBottom: 8 }}
                    >
                      <Box
                        sx={{
                          width: 112,
                          height: 112,
                          borderRadius: '28px',
                          background: 'linear-gradient(135deg, #fde047 0%, #f59e0b 55%, #ec4899 100%)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          boxShadow: '0 18px 42px rgba(251, 191, 36, 0.38)',
                          border: '3px solid rgba(255,255,255,0.45)'
                        }}
                      >
                        <Typography sx={{ fontSize: '3.2rem', lineHeight: 1 }}>
                          {surpriseIndex === null ? '🎁' : SURPRISE_CARDS[surpriseIndex].emoji}
                        </Typography>
                      </Box>
                    </motion.div>

                    {surpriseIndex === null ? (
                      <Typography variant='body2' sx={{ color: '#cbd5e1', maxWidth: 280 }}>
                        Click the gift box above to unwrap your special birthday wish &amp; trigger a confetti blast!
                      </Typography>
                    ) : (
                      <motion.div
                        key={surpriseIndex}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3 }}
                      >
                        <Typography variant='h6' sx={{ color: '#fde68a', fontWeight: 800, mb: 0.5 }}>
                          {SURPRISE_CARDS[surpriseIndex].title}
                        </Typography>
                        <Typography variant='body2' sx={{ color: '#e2e8f0', maxWidth: 300, lineHeight: 1.6 }}>
                          {SURPRISE_CARDS[surpriseIndex].text}
                        </Typography>
                      </motion.div>
                    )}

                    <Button
                      size='small'
                      onClick={handleOpenSurprise}
                      sx={{
                        mt: 1,
                        borderRadius: '999px',
                        px: 2.6,
                        py: 0.85,
                        textTransform: 'none',
                        fontWeight: 800,
                        color: '#0f172a',
                        background: 'linear-gradient(135deg, #fde047 0%, #f59e0b 100%)',
                        '&:hover': { background: 'linear-gradient(135deg, #fef08a 0%, #fbbf24 100%)' }
                      }}
                    >
                      {surpriseIndex === null ? 'Unwrap Surprise 🎁' : 'Next Surprise ✨'}
                    </Button>
                  </Box>
                </Box>
              )}

              {isAbhinav && (
                <Box sx={{ textAlign: 'center', pt: 1, pb: 2 }}>
                  <Typography variant='caption' sx={{ color: '#cbd5e1', fontWeight: 700, letterSpacing: 0.6 }}>
                    Crafted with ❤️ &amp; late-night coffee by the <span style={{ color: '#fde68a' }}>IT Team</span> •
                    Happy Birthday Abhinav Sir 🎂
                  </Typography>
                </Box>
              )}
            </Box>
          </Dialog>
        )}
      </AnimatePresence>

      {/* Floating Re-open Pill after entering dashboard */}
      {dismissed && !open && (
        <Tooltip title="Open Today's Birthday Celebration" arrow>
          <Fab
            variant='extended'
            onClick={() => {
              setOpen(true)
              setBurstKey(k => k + 1)
            }}
            sx={{
              position: 'fixed',
              bottom: 24,
              right: 24,
              zIndex: 1200,
              fontWeight: 800,
              textTransform: 'none',
              color: '#0f172a',
              background: 'linear-gradient(135deg, #fde047 0%, #f59e0b 100%)',
              boxShadow: '0 10px 28px rgba(245, 158, 11, 0.4)',
              '&:hover': {
                background: 'linear-gradient(135deg, #fef08a 0%, #fbbf24 100%)'
              }
            }}
          >
            <FavoriteIcon sx={{ mr: 1, color: '#e11d48', fontSize: 18 }} />
            Celebrate {isAbhinav ? 'Abhinav Sir' : activePerson.first_name}&apos;s Birthday!
          </Fab>
        </Tooltip>
      )}
    </>
  )
}
