'use client'

import React, { useState, useEffect } from 'react'

import {
  Box,
  Typography,
  CircularProgress,
  Card,
  CardContent,
  IconButton,
  Fade,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Chip,
  Tooltip,
  alpha,
  useTheme
} from '@mui/material'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined'
import DownloadRoundedIcon from '@mui/icons-material/DownloadRounded'
import AutoStoriesRoundedIcon from '@mui/icons-material/AutoStoriesRounded'
import CloseIcon from '@mui/icons-material/Close'

import AchievementForm from '@/components/acheivement/AchievementForm'

const API_URL = process.env.NEXT_PUBLIC_APP_URL + '/achievements'

const DUMMY_IMAGE =
  'https://img.freepik.com/premium-vector/figure-wooden-dummy-climb-up-wooden-stairs-concept-career-up-business-growth-up-success-life-management-achievement-concept-success_131476-99.jpg'

const Achievement = () => {
  const theme = useTheme()
  const isDark = theme.palette.mode === 'dark'

  const [achievements, setAchievements] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [selectedDescription, setSelectedDescription] = useState('')
  const [userData, setUserData] = useState<any>(null)

  useEffect(() => {
    const storedUser = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('user') || '{}') : {}

    setUserData(storedUser)
    fetchAchievements()
  }, [])

  const fetchAchievements = async () => {
    setLoading(true)

    try {
      const storedUser = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('user') || '{}') : {}
      const companyId = storedUser?.company_id

      if (!companyId) {
        setLoading(false)
        
return
      }

      const response = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/achievements/get-by/${companyId}`)

      if (!response.ok) {
        throw new Error(`Error: ${response.statusText}`)
      }

      const data = await response.json()

      setAchievements(data)
    } catch (error) {
      console.error('Error fetching achievements:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this achievement?')) {
      try {
        const response = await fetch(`${API_URL}/${id}`, { method: 'DELETE' })

        if (response.ok) {
          fetchAchievements()
        }
      } catch (error) {
        console.error('Error deleting achievement:', error)
      }
    }
  }

  const truncateDescription = (text: string, maxLength = 150) => {
    if (!text) return 'N/A'
    if (text.length <= maxLength) return text
    
return text.substring(0, maxLength).trim() + '...'
  }

  const handleReadMore = (description: string) => {
    setSelectedDescription(description)
    setModalOpen(true)
  }

  const renderMedia = (fileUrl: string) => {
    const mediaStyle: React.CSSProperties = {
      width: '100%',
      height: '100%',
      objectFit: 'cover'
    }

    if (!fileUrl) {
      return <img src={DUMMY_IMAGE} alt='Default Achievement' style={mediaStyle} />
    }

    if (fileUrl.match(/\.(jpeg|jpg|png|gif|webp)$/i)) {
      return (
        <>
          <img src={fileUrl} alt='Achievement' style={mediaStyle} />
          <Button
            variant='contained'
            startIcon={<DownloadRoundedIcon fontSize='small' />}
            size='small'
            component='a'
            href={fileUrl}
            download
            sx={{
              position: 'absolute',
              bottom: 10,
              left: 10,
              bgcolor: 'rgba(15, 23, 42, 0.72)',
              backdropFilter: 'blur(6px)',
              color: '#fff',
              borderRadius: '8px',
              textTransform: 'none',
              fontSize: '0.75rem',
              '&:hover': { bgcolor: 'rgba(15, 23, 42, 0.9)' }
            }}
          >
            Download
          </Button>
        </>
      )
    }

    if (fileUrl.match(/\.(mp4|mov|avi|webm)$/i)) {
      return (
        <video controls style={mediaStyle}>
          <source src={fileUrl} type='video/mp4' />
          Your browser does not support the video tag.
        </video>
      )
    }

    if (fileUrl.match(/\.(pdf)$/i)) {
      return (
        <>
          <iframe src={fileUrl} title='PDF Document' style={mediaStyle} />
          <Button
            variant='contained'
            startIcon={<DownloadRoundedIcon fontSize='small' />}
            size='small'
            component='a'
            href={fileUrl}
            download
            sx={{
              position: 'absolute',
              bottom: 10,
              left: 10,
              bgcolor: 'rgba(15, 23, 42, 0.72)',
              backdropFilter: 'blur(6px)',
              color: '#fff',
              borderRadius: '8px',
              textTransform: 'none',
              fontSize: '0.75rem',
              '&:hover': { bgcolor: 'rgba(15, 23, 42, 0.9)' }
            }}
          >
            Download
          </Button>
        </>
      )
    }

    return <img src={DUMMY_IMAGE} alt='Default Achievement' style={mediaStyle} />
  }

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
      {/* Header */}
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
              bgcolor: alpha('#8B5CF6', 0.12),
              color: '#8B5CF6'
            }}
          >
            <AutoStoriesRoundedIcon fontSize='small' />
          </Box>
          <Box>
            <Typography variant='h6' fontWeight={700} sx={{ lineHeight: 1.2 }}>
              Company Achievements
            </Typography>
            <Typography variant='caption' color='text.secondary'>
              Stories, wins & organizational milestones
            </Typography>
          </Box>
        </Box>

        <Chip
          label={`${achievements?.length || 0} Posts`}
          size='small'
          sx={{
            fontWeight: 700,
            bgcolor: alpha('#8B5CF6', 0.12),
            color: isDark ? '#C4B5FD' : '#6D28D9'
          }}
        />
      </Box>

      <CardContent sx={{ p: 2.5, flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
        {editId !== null && (
          <Box
            sx={{
              p: 2.5,
              bgcolor: alpha(theme.palette.primary.main, 0.08),
              borderRadius: '14px',
              border: '1px solid',
              borderColor: alpha(theme.palette.primary.main, 0.2)
            }}
          >
            <AchievementForm
              id={editId}
              onSuccess={() => {
                setEditId(null)
                fetchAchievements()
              }}
              onClose={() => setEditId(null)}
            />
          </Box>
        )}

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', py: 8 }}>
            <CircularProgress size={36} />
          </Box>
        ) : (
          <Fade in={!loading} timeout={400}>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {achievements?.length === 0 ? (
                <Box
                  sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    py: 6,
                    px: 3,
                    bgcolor: 'background.default',
                    borderRadius: '14px',
                    border: '1px dashed',
                    borderColor: 'divider'
                  }}
                >
                  <InfoOutlinedIcon sx={{ fontSize: 42, color: 'text.disabled', mb: 1 }} />
                  <Typography variant='subtitle2' color='text.secondary'>
                    No achievements found
                  </Typography>
                </Box>
              ) : (
                achievements?.map(achievement => (
                  <Box
                    key={achievement._id}
                    sx={{
                      display: 'flex',
                      flexDirection: { xs: 'column', sm: 'row' },
                      borderRadius: '14px',
                      overflow: 'hidden',
                      border: '1px solid',
                      borderColor: 'divider',
                      bgcolor: isDark ? 'rgba(255,255,255,0.025)' : '#F8FAFC',
                      transition: 'transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease',
                      '&:hover': {
                        transform: 'translateY(-2px)',
                        borderColor: alpha(theme.palette.primary.main, 0.4),
                        boxShadow: isDark
                          ? '0 10px 24px -8px rgba(2, 6, 23, 0.6)'
                          : '0 10px 24px -8px rgba(79, 70, 229, 0.12)'
                      }
                    }}
                  >
                    <Box
                      sx={{
                        width: { xs: '100%', sm: '40%' },
                        minHeight: 190,
                        maxHeight: 230,
                        position: 'relative',
                        overflow: 'hidden',
                        flexShrink: 0,
                        bgcolor: 'background.default'
                      }}
                    >
                      {renderMedia(achievement.fileUrl)}
                    </Box>

                    <Box
                      sx={{
                        flex: 1,
                        p: 2.5,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: 1.5
                      }}
                    >
                      <Box>
                        <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1 }}>
                          <Typography variant='subtitle1' fontWeight={700} color='text.primary' sx={{ mb: 1 }}>
                            {achievement.title || 'N/A'}
                          </Typography>

                          {userData && userData.role === '1' && (
                            <Box sx={{ display: 'flex', gap: 0.5, flexShrink: 0 }}>
                              <Tooltip title='Edit' arrow>
                                <IconButton onClick={() => setEditId(achievement._id)} color='primary' size='small'>
                                  <EditOutlinedIcon fontSize='small' />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title='Delete' arrow>
                                <IconButton onClick={() => handleDelete(achievement._id)} color='error' size='small'>
                                  <DeleteOutlineRoundedIcon fontSize='small' />
                                </IconButton>
                              </Tooltip>
                            </Box>
                          )}
                        </Box>

                        <Typography variant='body2' color='text.secondary' sx={{ lineHeight: 1.6 }}>
                          {truncateDescription(achievement.description)}
                        </Typography>
                      </Box>

                      {achievement.description?.length > 150 && (
                        <Button
                          size='small'
                          onClick={() => handleReadMore(achievement.description)}
                          startIcon={<InfoOutlinedIcon fontSize='small' />}
                          sx={{
                            alignSelf: 'flex-start',
                            textTransform: 'none',
                            fontWeight: 600,
                            borderRadius: '8px'
                          }}
                        >
                          Read More
                        </Button>
                      )}
                    </Box>
                  </Box>
                ))
              )}
            </Box>
          </Fade>
        )}
      </CardContent>

      <Dialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        maxWidth='md'
        fullWidth
        PaperProps={{
          sx: { borderRadius: '18px', backgroundImage: 'none' }
        }}
      >
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid', borderColor: 'divider' }}>
          <Typography variant='h6' fontWeight={700}>
            Achievement Details
          </Typography>
          <IconButton size='small' onClick={() => setModalOpen(false)}>
            <CloseIcon fontSize='small' />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ p: 3, mt: 1 }}>
          <Typography variant='body1' sx={{ lineHeight: 1.7, color: 'text.primary' }}>
            {selectedDescription}
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setModalOpen(false)} variant='contained' sx={{ borderRadius: '10px', px: 3 }}>
            Close
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  )
}

export default Achievement
