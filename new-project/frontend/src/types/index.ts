export interface Clip {
  id: string
  createdAt: string
  updatedAt: string
  status: 'queued' | 'rendering' | 'uploading' | 'rendered' | 'publishing' | 'published' | 'failed'
  videoUrl: string | null
  tiktokUrl: string | null
  kwaiUrl: string | null
  impressionsConfirmed: number
  totalRevenueConfirmed: number
  ecpmReal: number
  fraudScore: number
  statusPublicacao: string
  renderData: any
  metadata: any
}

export interface AdEvent {
  id: string
  clipId: string
  network: 'google' | 'meta'
  impressionId: string
  revenue: number
  country: string | null
  device: string | null
  timestamp: string
  validated: boolean
  ipAddress: string | null
  userAgent: string | null
  fingerprint: string | null
  fraudCheckData: any
}

export interface Withdrawal {
  id: string
  requestedAt: string
  amount: number
  pixKey: string
  pixKeyType: 'cpf' | 'cnpj' | 'email' | 'phone' | 'random'
  status: 'pending' | 'processing' | 'paid' | 'failed'
  paidAt: string | null
  transactionIdReal: string | null
  gatewayResponse: any
  webhookData: any
  failureReason: string | null
}

export interface Metrics {
  totalClips: number
  completedClips: number
  totalRevenue: number
  totalImpressions: number
  avgRevenuePerClip: number
  avgEcpm: number
  totalWithdrawn: number
  availableBalance: number
}

export interface AdminMetrics {
  id: string
  updatedAt: string
  totalClips: number
  totalRevenueReal: number
  availableBalanceReal: number
  totalWithdrawnReal: number
  avgRevenuePerClip: number
  avgEcpm: number
  totalImpressionsValid: number
  totalImpressionsFraud: number
}
