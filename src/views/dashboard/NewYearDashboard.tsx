'use client'

import { useEffect, useState } from 'react'

import Link from 'next/link'

import { Box, Button, Card, CardContent, Divider, Typography } from '@mui/material'

const NewYearWidget = ({ companyDetails, loading }: { companyDetails?: any; loading?: boolean }) => {
  void companyDetails
  void loading

  const [feeds, setFeeds] = useState<any[]>([])
  const [feedsLoading, setFeedsLoading] = useState<boolean>(true)

  useEffect(() => {
    if (typeof window === 'undefined') return

    const token = localStorage.getItem('token')

    const loadFeeds = async () => {
      try {
        setFeedsLoading(true)

        const res = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/feeds/my-feeds`, {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined
        })

        const data = await res.json()

        if (Array.isArray(data)) {
          setFeeds(data.slice(0, 3))
        }
      } catch {
        setFeeds([])
      } finally {
        setFeedsLoading(false)
      }
    }

    loadFeeds()
  }, [])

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
      <CardContent sx={{ p: 2.5, flex: 1, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        {/* Header */}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
          <Box>
            <Typography variant='subtitle1' fontWeight={700} color='text.primary' lineHeight={1.25}>
              Announcements
            </Typography>
            <Typography variant='caption' color='text.secondary'>
              Latest updates for you
            </Typography>
          </Box>

          <Link href='/announcements' style={{ textDecoration: 'none' }}>
            <Button
              size='small'
              variant='outlined'
              sx={{
                borderRadius: '8px',
                textTransform: 'none',
                fontWeight: 600,
                fontSize: '0.75rem',
                px: 1.5,
                py: 0.4,
                borderColor: 'divider',
                color: 'primary.main'
              }}
            >
              View all
            </Button>
          </Link>
        </Box>

        {/* Announcements List */}
        {feedsLoading ? (
          <Typography variant='body2' color='text.secondary' sx={{ py: 3 }}>
            Loading announcements...
          </Typography>
        ) : feeds.length === 0 ? (
          <Typography variant='body2' color='text.secondary' sx={{ py: 3 }}>
            No new announcements right now.
          </Typography>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column' }}>
            {feeds.map((feed, idx) => (
              <Box key={feed._id || idx}>
                {idx > 0 && <Divider />}
                <Link href='/announcements' style={{ textDecoration: 'none' }}>
                  <Box
                    sx={{
                      py: 1.35,
                      display: 'flex',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      gap: 2,
                      transition: 'opacity 0.15s ease',
                      '&:hover': { opacity: 0.8 }
                    }}
                  >
                    <Box sx={{ minWidth: 0, flex: 1 }}>
                      <Typography variant='subtitle2' fontWeight={700} color='text.primary' noWrap>
                        {feed.title || 'Announcement'}
                      </Typography>
                      <Typography variant='caption' color='text.secondary' noWrap display='block'>
                        {feed.description || 'Tap to view full update'}
                      </Typography>
                    </Box>

                    {feed.createdAt && (
                      <Typography variant='caption' color='text.secondary' sx={{ flexShrink: 0, pt: 0.25 }}>
                        {new Date(feed.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                      </Typography>
                    )}
                  </Box>
                </Link>
              </Box>
            ))}
          </Box>
        )}
      </CardContent>
    </Card>
  )
}

export default NewYearWidget
