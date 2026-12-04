'use client'

import React, { useEffect, useRef, memo } from 'react'

import { Card, Box, Typography, Chip, alpha, useTheme } from '@mui/material'
import ShowChartRoundedIcon from '@mui/icons-material/ShowChartRounded'

function TradingViewWidget() {
  const theme = useTheme()
  const isDark = theme.palette.mode === 'dark'
  const container = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const el = container.current

    if (!el) return

    el.innerHTML = ''
    const widgetDiv = document.createElement('div')

    widgetDiv.className = 'tradingview-widget-container__widget'
    el.appendChild(widgetDiv)

    const script = document.createElement('script')

    script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-hotlists.js'
    script.type = 'text/javascript'
    script.async = true
    script.innerHTML = JSON.stringify({
      colorTheme: isDark ? 'dark' : 'light',
      dateRange: '3M',
      exchange: 'BSE',
      showChart: true,
      locale: 'en',
      largeChartUrl: '',
      isTransparent: true,
      showSymbolLogo: true,
      showFloatingTooltip: true,
      width: '100%',
      height: '420',
      plotLineColorGrowing: 'rgba(79, 70, 229, 1)',
      plotLineColorFalling: 'rgba(239, 68, 68, 1)',
      gridLineColor: 'rgba(42, 46, 57, 0)',
      scaleFontColor: isDark ? 'rgba(226, 232, 240, 0.9)' : 'rgba(15, 23, 42, 0.9)',
      belowLineFillColorGrowing: 'rgba(79, 70, 229, 0.14)',
      belowLineFillColorFalling: 'rgba(239, 68, 68, 0.12)',
      belowLineFillColorGrowingBottom: 'rgba(79, 70, 229, 0)',
      belowLineFillColorFallingBottom: 'rgba(239, 68, 68, 0)',
      symbolActiveColor: 'rgba(79, 70, 229, 0.12)'
    })

    el.appendChild(script)

    return () => {
      if (el) {
        el.innerHTML = ''
      }
    }
  }, [isDark])

  return (
    <Card
      sx={{
        borderRadius: '18px',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden'
      }}
    >
      <Box
        sx={{
          px: 3,
          py: 2.25,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid',
          borderColor: 'divider'
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box
            sx={{
              width: 38,
              height: 38,
              borderRadius: '10px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              bgcolor: alpha('#10B981', 0.12),
              color: '#10B981'
            }}
          >
            <ShowChartRoundedIcon fontSize='small' />
          </Box>
          <Box>
            <Typography variant='h6' fontWeight={700} sx={{ lineHeight: 1.2 }}>
              Market Watch
            </Typography>
            <Typography variant='caption' color='text.secondary'>
              Live BSE market hotlists
            </Typography>
          </Box>
        </Box>

        <Chip
          label='BSE · 3M'
          size='small'
          sx={{
            fontWeight: 700,
            bgcolor: alpha('#10B981', 0.12),
            color: isDark ? '#6EE7B7' : '#047857'
          }}
        />
      </Box>

      <Box sx={{ p: 1.5, flex: 1 }}>
        <div className='tradingview-widget-container' ref={container} style={{ width: '100%' }} />
      </Box>
    </Card>
  )
}

export default memo(TradingViewWidget)
