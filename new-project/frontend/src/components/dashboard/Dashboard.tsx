import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { DollarSign, Video, TrendingUp, Wallet } from 'lucide-react'

interface DashboardProps {
  metrics: any
  clips: any[]
}

export function Dashboard({ metrics, clips }: DashboardProps) {
  if (!metrics) return null

  const recentClips = clips.slice(0, 10)

  const revenueData = recentClips.map((clip) => ({
    id: clip.id.slice(0, 8),
    receita: clip.totalRevenueConfirmed,
  }))

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value)
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          icon={<DollarSign className="w-6 h-6" />}
          title="Receita Total"
          value={formatCurrency(metrics.totalRevenue)}
          subtitle="Confirmada pelas redes"
          color="green"
        />
        <MetricCard
          icon={<Wallet className="w-6 h-6" />}
          title="Saldo Disponível"
          value={formatCurrency(metrics.availableBalance)}
          subtitle="Para saque via PIX"
          color="blue"
        />
        <MetricCard
          icon={<Video className="w-6 h-6" />}
          title="Total de Clipes"
          value={metrics.totalClips.toString()}
          subtitle={`${metrics.completedClips} publicados`}
          color="purple"
        />
        <MetricCard
          icon={<TrendingUp className="w-6 h-6" />}
          title="eCPM Médio"
          value={formatCurrency(metrics.avgEcpm)}
          subtitle={`${metrics.totalImpressions} impressões`}
          color="orange"
        />
      </div>

      <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
        <h2 className="text-xl font-bold text-white mb-4">Receita por Clipe (Últimos 10)</h2>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={revenueData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis dataKey="id" stroke="#9CA3AF" />
            <YAxis stroke="#9CA3AF" />
            <Tooltip
              contentStyle={{
                backgroundColor: '#1F2937',
                border: '1px solid #374151',
                borderRadius: '0.5rem',
                color: '#F9FAFB',
              }}
              formatter={(value: number) => formatCurrency(value)}
            />
            <Bar dataKey="receita" fill="#3B82F6" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
        <h2 className="text-xl font-bold text-white mb-4">Clipes Recentes</h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left border-b border-gray-800">
                <th className="pb-3 text-gray-400 font-medium">ID</th>
                <th className="pb-3 text-gray-400 font-medium">Status</th>
                <th className="pb-3 text-gray-400 font-medium">Impressões</th>
                <th className="pb-3 text-gray-400 font-medium">Receita</th>
                <th className="pb-3 text-gray-400 font-medium">eCPM</th>
                <th className="pb-3 text-gray-400 font-medium">TikTok</th>
                <th className="pb-3 text-gray-400 font-medium">Kwai</th>
              </tr>
            </thead>
            <tbody>
              {recentClips.map((clip) => (
                <tr key={clip.id} className="border-b border-gray-800">
                  <td className="py-3 text-gray-300 font-mono text-sm">
                    {clip.id.slice(0, 8)}...
                  </td>
                  <td className="py-3">
                    <StatusBadge status={clip.status} />
                  </td>
                  <td className="py-3 text-gray-300">{clip.impressionsConfirmed}</td>
                  <td className="py-3 text-green-400 font-semibold">
                    {formatCurrency(clip.totalRevenueConfirmed)}
                  </td>
                  <td className="py-3 text-gray-300">
                    {formatCurrency(clip.ecpmReal)}
                  </td>
                  <td className="py-3">
                    {clip.tiktokUrl ? (
                      <a
                        href={clip.tiktokUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-400 hover:underline"
                      >
                        Ver
                      </a>
                    ) : (
                      <span className="text-gray-600">-</span>
                    )}
                  </td>
                  <td className="py-3">
                    {clip.kwaiUrl ? (
                      <a
                        href={clip.kwaiUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-400 hover:underline"
                      >
                        Ver
                      </a>
                    ) : (
                      <span className="text-gray-600">-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function MetricCard({ icon, title, value, subtitle, color }: any) {
  const colorClasses = {
    green: 'bg-green-500/10 text-green-500',
    blue: 'bg-blue-500/10 text-blue-500',
    purple: 'bg-purple-500/10 text-purple-500',
    orange: 'bg-orange-500/10 text-orange-500',
  }

  return (
    <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
      <div className="flex items-center justify-between">
        <div className={`p-3 rounded-lg ${colorClasses[color]}`}>{icon}</div>
      </div>
      <div className="mt-4">
        <h3 className="text-gray-400 text-sm font-medium">{title}</h3>
        <p className="text-2xl font-bold text-white mt-2">{value}</p>
        <p className="text-gray-500 text-xs mt-1">{subtitle}</p>
      </div>
    </div>
  )
}

function StatusBadge({ status }: { status: string }) {
  const statusConfig: Record<string, { label: string; color: string }> = {
    queued: { label: 'Na Fila', color: 'bg-gray-500/20 text-gray-400' },
    rendering: { label: 'Renderizando', color: 'bg-yellow-500/20 text-yellow-400' },
    uploading: { label: 'Enviando', color: 'bg-blue-500/20 text-blue-400' },
    publishing: { label: 'Publicando', color: 'bg-purple-500/20 text-purple-400' },
    published: { label: 'Publicado', color: 'bg-green-500/20 text-green-400' },
    failed: { label: 'Falhou', color: 'bg-red-500/20 text-red-400' },
  }

  const config = statusConfig[status] || statusConfig.queued

  return (
    <span className={`px-3 py-1 rounded-full text-xs font-medium ${config.color}`}>
      {config.label}
    </span>
  )
}
