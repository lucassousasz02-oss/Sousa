'use client'

import { useEffect, useState } from 'react'
import { Dashboard } from '@/components/dashboard/Dashboard'
import { ClipGenerator } from '@/components/clips/ClipGenerator'
import { WithdrawalPanel } from '@/components/withdrawals/WithdrawalPanel'
import { useWebSocket } from '@/hooks/useWebSocket'
import { api } from '@/lib/api'

export default function Home() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'clips' | 'withdrawals'>('dashboard')
  const [metrics, setMetrics] = useState<any>(null)
  const [clips, setClips] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const socket = useWebSocket()

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    if (!socket) return

    socket.on('clip:update', (data) => {
      loadClips()
    })

    socket.on('revenue:update', () => {
      loadMetrics()
    })

    socket.on('withdrawal:update', () => {
      loadMetrics()
    })

    return () => {
      socket.off('clip:update')
      socket.off('revenue:update')
      socket.off('withdrawal:update')
    }
  }, [socket])

  const loadData = async () => {
    try {
      setLoading(true)
      await Promise.all([loadMetrics(), loadClips()])
    } finally {
      setLoading(false)
    }
  }

  const loadMetrics = async () => {
    const response = await api.get('/clips/stats/overview')
    setMetrics(response.data)
  }

  const loadClips = async () => {
    const response = await api.get('/clips')
    setClips(response.data)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-white text-xl">Carregando...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-950">
      <header className="bg-gray-900 border-b border-gray-800">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <h1 className="text-2xl font-bold text-white">Video SaaS Platform</h1>
          <p className="text-gray-400 text-sm">Monetização Real via Anúncios</p>
        </div>
      </header>

      <nav className="bg-gray-900 border-b border-gray-800">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex space-x-8">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`py-4 px-2 border-b-2 font-medium text-sm ${
                activeTab === 'dashboard'
                  ? 'border-blue-500 text-blue-500'
                  : 'border-transparent text-gray-400 hover:text-gray-300'
              }`}
            >
              Dashboard
            </button>
            <button
              onClick={() => setActiveTab('clips')}
              className={`py-4 px-2 border-b-2 font-medium text-sm ${
                activeTab === 'clips'
                  ? 'border-blue-500 text-blue-500'
                  : 'border-transparent text-gray-400 hover:text-gray-300'
              }`}
            >
              Gerar Clipes
            </button>
            <button
              onClick={() => setActiveTab('withdrawals')}
              className={`py-4 px-2 border-b-2 font-medium text-sm ${
                activeTab === 'withdrawals'
                  ? 'border-blue-500 text-blue-500'
                  : 'border-transparent text-gray-400 hover:text-gray-300'
              }`}
            >
              Saques
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {activeTab === 'dashboard' && <Dashboard metrics={metrics} clips={clips} />}
        {activeTab === 'clips' && <ClipGenerator onClipCreated={loadClips} />}
        {activeTab === 'withdrawals' && <WithdrawalPanel availableBalance={metrics?.availableBalance || 0} />}
      </main>
    </div>
  )
}
