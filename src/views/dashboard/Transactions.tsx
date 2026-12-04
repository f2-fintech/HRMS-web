'use client'

import { useEffect, useState } from 'react'

import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  IconButton,
  Modal,
  TextField,
  Tooltip,
  Typography
} from '@mui/material'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import CloseIcon from '@mui/icons-material/Close'
import { toast, ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'

const Welcome = () => {
  const [open, setOpen] = useState(false)
  const [quote, setQuote] = useState('')
  const [author, setAuthor] = useState('')
  const [latestQuote, setLatestQuote] = useState<any>(null)
  const [isEditMode, setIsEditMode] = useState(false)
  const [userRole, setUserRole] = useState<string>('')

  useEffect(() => {
    const user = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('user') || '{}') : {}

    setUserRole(user.role || '')

    const fetchLatestQuote = async () => {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
      const company_id = user?.company_id || ''

      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/quotes`, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token} ${company_id}`,
            'Content-Type': 'application/json'
          }
        })

        const result = await response.json()
        const { data } = result

        if (Array.isArray(data) && data.length > 0) {
          const latest = data[0]

          setLatestQuote(latest)
          setQuote(latest.quote)
          setAuthor(latest.author)
          setIsEditMode(true)
        } else {
          setLatestQuote(null)
          setQuote('')
          setAuthor('')
          setIsEditMode(false)
        }
      } catch (error) {
        console.error('Error fetching latest quote:', error)
      }
    }

    if (user.id) {
      fetchLatestQuote()
    }
  }, [])

  const handleOpen = () => setOpen(true)
  const handleClose = () => setOpen(false)

  const handleSubmit = async () => {
    const { company_id } = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('user') || '{}') : {}

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/quotes/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quote, author, company_id })
      })

      const result = await response.json()

      if (response.ok) {
        toast.success(result.message)
        setOpen(false)
        setLatestQuote(result.data)
        setIsEditMode(true)
      } else {
        toast.error(result.message || 'Error saving the quote.')
      }
    } catch (error) {
      console.error('Error submitting quote:', error)
      toast.error('An unexpected error occurred.')
    }
  }

  const handleEdit = async () => {
    const { company_id } = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('user') || '{}') : {}

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/quotes/update/${latestQuote._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quote, author, company_id })
      })

      const result = await response.json()

      if (response.ok) {
        toast.success(result.message)
        setOpen(false)
        setLatestQuote(result.data)
      } else {
        toast.error(result.message || 'Error updating the quote.')
      }
    } catch (error) {
      console.error('Error editing quote:', error)
      toast.error('An unexpected error occurred.')
    }
  }

  const fallbackQuote = 'Help people reach financial freedom faster with a simple, transparent journey.'

  return (
    <>
      <ToastContainer />
      <Card
        sx={{
          width: '100%',
          height: '100%',
          borderRadius: '14px',
          border: 'none',
          background: 'linear-gradient(145deg, #352D9E 0%, #3B2FD9 100%)',
          color: '#FFFFFF',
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
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.25 }}>
              <Chip
                label='Our mission'
                size='small'
                sx={{
                  height: 22,
                  fontSize: '0.68rem',
                  fontWeight: 600,
                  bgcolor: 'rgba(255,255,255,0.16)',
                  color: '#FFFFFF'
                }}
              />

              {userRole === '1' && (
                <Tooltip title={isEditMode ? 'Edit mission quote' : 'Add mission quote'} arrow>
                  <IconButton
                    size='small'
                    onClick={handleOpen}
                    sx={{
                      color: 'rgba(255,255,255,0.8)',
                      '&:hover': { bgcolor: 'rgba(255,255,255,0.12)', color: '#FFFFFF' }
                    }}
                  >
                    <EditOutlinedIcon sx={{ fontSize: 16 }} />
                  </IconButton>
                </Tooltip>
              )}
            </Box>

            <Typography
              variant='subtitle1'
              sx={{
                color: '#FFFFFF',
                fontWeight: 700,
                lineHeight: 1.4,
                fontSize: '0.95rem',
                mb: 0.75,
                display: '-webkit-box',
                WebkitLineClamp: 3,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden'
              }}
            >
              {latestQuote?.quote || fallbackQuote}
            </Typography>

            <Typography variant='caption' sx={{ color: 'rgba(255,255,255,0.72)', fontWeight: 500 }}>
              — {latestQuote?.author || 'Harpreet Singh'}
            </Typography>
          </Box>

          <Box>
            <Divider sx={{ borderColor: 'rgba(255,255,255,0.16)', mb: 1.25 }} />
            <Typography variant='subtitle2' sx={{ color: '#FFFFFF', fontWeight: 700, mb: 0.25 }}>
              Target: ₹25 Cr together
            </Typography>
            <Typography variant='caption' sx={{ color: 'rgba(255,255,255,0.74)', lineHeight: 1.4, display: 'block' }}>
              Stay consistent and hit our goal before month end.
            </Typography>
          </Box>
        </CardContent>
      </Card>

      {/* Quote Modal */}
      <Modal open={open} onClose={handleClose} aria-labelledby='quote-modal'>
        <Box
          sx={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: { xs: '92%', sm: 440 },
            bgcolor: 'background.paper',
            borderRadius: '16px',
            border: '1px solid',
            borderColor: 'divider',
            boxShadow: 24,
            p: 3.5,
            outline: 'none'
          }}
        >
          <Box display='flex' justifyContent='space-between' alignItems='center' mb={2.5}>
            <Typography variant='h6' fontWeight={700}>
              {isEditMode ? 'Edit Mission Quote' : 'Add Mission Quote'}
            </Typography>
            <IconButton size='small' onClick={handleClose}>
              <CloseIcon fontSize='small' />
            </IconButton>
          </Box>

          <TextField
            fullWidth
            multiline
            minRows={3}
            label='Quote'
            placeholder='Enter an inspiring quote...'
            value={quote}
            onChange={e => setQuote(e.target.value)}
            sx={{ mb: 2.5 }}
          />
          <TextField
            fullWidth
            label='Author'
            placeholder='e.g. Harpreet Singh'
            value={author}
            onChange={e => setAuthor(e.target.value)}
            sx={{ mb: 3 }}
          />

          <Button
            variant='contained'
            onClick={isEditMode ? handleEdit : handleSubmit}
            fullWidth
            sx={{ borderRadius: '10px', py: 1.2, fontWeight: 600 }}
          >
            {isEditMode ? 'Save Changes' : 'Publish Quote'}
          </Button>
        </Box>
      </Modal>
    </>
  )
}

export default Welcome
