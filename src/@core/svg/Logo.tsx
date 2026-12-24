import React, { useEffect } from 'react'

import { useDispatch, useSelector } from 'react-redux'

import { fetchConfiguration } from '@/redux/features/configuration/configurationSlice'
import type { RootState, AppDispatch } from '@/redux/store'

const Logo = () => {
  const dispatch = useDispatch<AppDispatch>()

  const { data: configuration, loading } = useSelector((state: RootState) => state.configuration)

  useEffect(() => {
    if (!configuration) {
      dispatch(fetchConfiguration())
    }
  }, [dispatch, configuration])

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '56px', width: '56px' }}>
        <div className='spinner' />
      </div>
    )
  }

  return (
    <img
      src={configuration?.image || '/images/logos/placeholder-logo.png'}
      alt='Logo'
      style={{
        height: '56px',
        width: 'auto',
        maxWidth: '170px',
        objectFit: 'contain',
        borderRadius: '10px',
        display: 'block'
      }}
    />
  )
}

export default Logo
