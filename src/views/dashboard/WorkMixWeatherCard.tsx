'use client'

import { useEffect, useMemo, useState } from 'react'

import { useDispatch, useSelector } from 'react-redux'
import { Box, Card, CardContent, Chip, LinearProgress, Skeleton, Typography, alpha, useTheme } from '@mui/material'
import ApartmentOutlinedIcon from '@mui/icons-material/ApartmentOutlined'
import HomeWorkOutlinedIcon from '@mui/icons-material/HomeWorkOutlined'
import DirectionsWalkOutlinedIcon from '@mui/icons-material/DirectionsWalkOutlined'
import FreeBreakfastOutlinedIcon from '@mui/icons-material/FreeBreakfastOutlined'

import type { AppDispatch, RootState } from '@/redux/store'
import { fetchBreaksById } from '@/redux/features/breaksheets/breaksSlice'

const formatDurationShort = (obj: any) => {
  const h = Number(obj?.h ?? obj?.hours ?? 0)
  const m = Number(obj?.m ?? obj?.minutes ?? 0)

  if (h === 0 && m === 0) return '0m'

  return h > 0 ? `${h}h ${m}m` : `${m}m`
}

const WorkMixWeatherCard = () => {
  const theme = useTheme()
  const isDark = theme.palette.mode === 'dark'
  const dispatch = useDispatch<AppDispatch>()

  const totalWorkingHours = useSelector((state: RootState) => state.punches?.totalWorkingHours)
  const breaks = useSelector((state: RootState) => state.breaks?.breaks)

  const [weather, setWeather] = useState<any>(null)
  const [loadingWeather, setLoadingWeather] = useState<boolean>(true)

  useEffect(() => {
    if (typeof window === 'undefined') return

    const user = JSON.parse(localStorage.getItem('user') || '{}')

    if (user?.id) {
      dispatch(fetchBreaksById(user.id))
    }

    const fetchWeather = async (lat: number, lon: number) => {
      setLoadingWeather(true)

      try {
        const res = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`
        )

        const data = await res.json()

        setWeather(data.current_weather || null)
      } catch {
        setWeather(null)
      } finally {
        setLoadingWeather(false)
      }
    }

    if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        position => {
          fetchWeather(position.coords.latitude, position.coords.longitude)
        },
        () => {
          setLoadingWeather(false)
        }
      )
    } else {
      setLoadingWeather(false)
    }
  }, [dispatch])

  const todayBreaksCount = useMemo(() => {
    if (!Array.isArray(breaks)) return 0
    const todayIso = new Date().toISOString().split('T')[0]

    return breaks.filter((b: any) => (b?.date ? String(b.date).startsWith(todayIso) : true)).length
  }, [breaks])

  const tTotal = totalWorkingHours?.total || {}

  const workedSec =
    Number(tTotal.h ?? tTotal.hours ?? 0) * 3600 +
    Number(tTotal.m ?? tTotal.minutes ?? 0) * 60 +
    Number(tTotal.s ?? tTotal.seconds ?? 0)

  const shiftPct = Math.min(100, Math.round((workedSec / (9 * 3600)) * 100))

  const tiles = [
    {
      label: 'Office',
      value: formatDurationShort(totalWorkingHours?.OFFICE),
      icon: <ApartmentOutlinedIcon sx={{ fontSize: 16 }} />,
      color: '#3B2FD9'
    },
    {
      label: 'Home',
      value: formatDurationShort(totalWorkingHours?.HOME),
      icon: <HomeWorkOutlinedIcon sx={{ fontSize: 16 }} />,
      color: '#10B981'
    },
    {
      label: 'Field',
      value: formatDurationShort(totalWorkingHours?.FIELD),
      icon: <DirectionsWalkOutlinedIcon sx={{ fontSize: 16 }} />,
      color: '#F59E0B'
    },
    {
      label: 'Breaks today',
      value: `${todayBreaksCount}`,
      icon: <FreeBreakfastOutlinedIcon sx={{ fontSize: 16 }} />,
      color: '#EC4899'
    }
  ]

  return (
    <Card
      sx={{
        width: '100%',
        height: '100%',
        borderRadius: '14px',
        display: 'flex',
        flexDirection: 'column'
      }}
    >
      <CardContent
        sx={{
          p: 2.25,
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 1.5
        }}
      >
        {/* Header */}
        <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1 }}>
          <Box>
            <Typography variant='subtitle1' fontWeight={700} color='text.primary' lineHeight={1.25}>
              Today&apos;s work mix
            </Typography>
            <Typography variant='caption' color='text.secondary'>
              Hours by mode and breaks
            </Typography>
          </Box>

          <Chip
            label={`Total: ${formatDurationShort(totalWorkingHours?.total)}`}
            size='small'
            sx={{
              height: 24,
              fontSize: '0.7rem',
              fontWeight: 700,
              bgcolor: alpha(theme.palette.primary.main, 0.1),
              color: 'primary.main'
            }}
          />
        </Box>

        {/* 2x2 Work Mode Tiles */}
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 1.25 }}>
          {tiles.map(tile => (
            <Box
              key={tile.label}
              sx={{
                px: 1.5,
                py: 1.25,
                borderRadius: '10px',
                bgcolor: isDark ? 'rgba(255,255,255,0.04)' : '#F5F6FA',
                display: 'flex',
                alignItems: 'center',
                gap: 1.25
              }}
            >
              <Box
                sx={{
                  width: 30,
                  height: 30,
                  borderRadius: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  bgcolor: alpha(tile.color, 0.12),
                  color: tile.color,
                  flexShrink: 0
                }}
              >
                {tile.icon}
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant='subtitle1' fontWeight={800} color='text.primary' lineHeight={1.15}>
                  {tile.value}
                </Typography>
                <Typography variant='caption' color='text.secondary' display='block' noWrap>
                  {tile.label}
                </Typography>
              </Box>
            </Box>
          ))}
        </Box>

        {/* Shift Target Progress + Local Weather */}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
          <Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
              <Typography variant='caption' color='text.secondary' fontWeight={500}>
                Daily shift progress
              </Typography>
              <Typography variant='caption' color='text.primary' fontWeight={700}>
                {shiftPct}% of 9h
              </Typography>
            </Box>
            <LinearProgress
              variant='determinate'
              value={shiftPct}
              sx={{
                height: 5,
                borderRadius: '999px',
                bgcolor: isDark ? 'rgba(255,255,255,0.08)' : '#E5E7EB'
              }}
            />
          </Box>

          <Box
            sx={{
              px: 1.5,
              py: 1,
              borderRadius: '10px',
              bgcolor: isDark ? 'rgba(255,255,255,0.04)' : '#F5F6FA',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1
            }}
          >
            <Chip
              label='Local weather'
              size='small'
              sx={{
                height: 22,
                fontSize: '0.68rem',
                fontWeight: 700,
                bgcolor: alpha(theme.palette.primary.main, 0.12),
                color: 'primary.main'
              }}
            />

            {loadingWeather ? (
              <Skeleton width={110} height={18} />
            ) : weather ? (
              <>
                <Typography variant='caption' color='text.secondary' noWrap sx={{ flex: 1 }}>
                  {weather.weathercode === 0 ? 'Clear sky' : 'Partly cloudy'}
                  {weather.windspeed !== undefined ? `, ${weather.windspeed} km/h` : ''}
                </Typography>
                <Typography variant='subtitle2' fontWeight={800} color='primary.main' sx={{ flexShrink: 0 }}>
                  {Math.round(weather.temperature)}°C
                </Typography>
              </>
            ) : (
              <Typography variant='caption' color='text.secondary'>
                Unavailable
              </Typography>
            )}
          </Box>
        </Box>
      </CardContent>
    </Card>
  )
}

export default WorkMixWeatherCard
