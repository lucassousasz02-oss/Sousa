import { useState, useEffect } from 'react'
import { api } from '@/lib/api'
import { Loader2, DollarSign } from 'lucide-react'

interface WithdrawalPanelProps {
  availableBalance: number
}

export function WithdrawalPanel({ availableBalance }: WithdrawalPanelProps) {
  const [formData, setFormData] = useState({
    amount: '',
    pixKey: '',
    pixKeyType: 'cpf',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [withdrawals, setWithdrawals] = useState<any[]>([])

  useEffect(() => {
    loadWithdrawals()
  }, [])

  const loadWithdrawals = async () => {
    try {
      const response = await api.get('/withdrawals')
      setWithdrawals(response.data)
    } catch (err) {
      console.error('Erro ao carregar saques:', err)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      await api.post('/withdrawals', {
        amount: parseFloat(formData.amount),
        pixKey: formData.pixKey,
        pixKeyType: formData.pixKeyType,
      })
      setFormData({ amount: '', pixKey: '', pixKeyType: 'cpf' })
      loadWithdrawals()
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erro ao solicitar saque')
    } finally {
      setLoading(false)
    }
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value)
  }

  return (
    <div className="space-y-6">
      <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-white">Solicitar Saque via PIX</h2>
            <p className="text-gray-400 text-sm mt-1">Liquidação real via Pagar.me</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-400">Saldo Disponível</p>
            <p className="text-3xl font-bold text-green-400">{formatCurrency(availableBalance)}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Valor do Saque *
            </label>
            <div className="relative">
              <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
              <input
                type="number"
                step="0.01"
                min="10"
                max={availableBalance}
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                required
                className="w-full pl-10 pr-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-blue-500"
                placeholder="R$ 10,00 mínimo"
              />
            </div>
            <p className="text-xs text-gray-500 mt-1">Valor mínimo: R$ 10,00</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Tipo de Chave PIX
            </label>
            <select
              value={formData.pixKeyType}
              onChange={(e) => setFormData({ ...formData, pixKeyType: e.target.value })}
              className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-blue-500"
            >
              <option value="cpf">CPF</option>
              <option value="cnpj">CNPJ</option>
              <option value="email">E-mail</option>
              <option value="phone">Telefone</option>
              <option value="random">Chave Aleatória</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Chave PIX *
            </label>
            <input
              type="text"
              value={formData.pixKey}
              onChange={(e) => setFormData({ ...formData, pixKey: e.target.value })}
              required
              className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-blue-500"
              placeholder="Digite sua chave PIX"
            />
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500 text-red-400 px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || availableBalance < 10}
            className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors flex items-center justify-center"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Processando...
              </>
            ) : (
              'Solicitar Saque'
            )}
          </button>
        </form>
      </div>

      <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
        <h3 className="text-xl font-bold text-white mb-4">Histórico de Saques</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left border-b border-gray-800">
                <th className="pb-3 text-gray-400 font-medium">Data</th>
                <th className="pb-3 text-gray-400 font-medium">Valor</th>
                <th className="pb-3 text-gray-400 font-medium">Chave PIX</th>
                <th className="pb-3 text-gray-400 font-medium">Status</th>
                <th className="pb-3 text-gray-400 font-medium">ID Transação</th>
              </tr>
            </thead>
            <tbody>
              {withdrawals.map((withdrawal) => (
                <tr key={withdrawal.id} className="border-b border-gray-800">
                  <td className="py-3 text-gray-300">
                    {new Date(withdrawal.requestedAt).toLocaleString('pt-BR')}
                  </td>
                  <td className="py-3 text-white font-semibold">
                    {formatCurrency(withdrawal.amount)}
                  </td>
                  <td className="py-3 text-gray-300 font-mono text-sm">
                    {withdrawal.pixKey}
                  </td>
                  <td className="py-3">
                    <WithdrawalStatusBadge status={withdrawal.status} />
                  </td>
                  <td className="py-3 text-gray-400 font-mono text-xs">
                    {withdrawal.transactionIdReal || '-'}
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

function WithdrawalStatusBadge({ status }: { status: string }) {
  const statusConfig: Record<string, { label: string; color: string }> = {
    pending: { label: 'Pendente', color: 'bg-yellow-500/20 text-yellow-400' },
    processing: { label: 'Processando', color: 'bg-blue-500/20 text-blue-400' },
    paid: { label: 'Pago', color: 'bg-green-500/20 text-green-400' },
    failed: { label: 'Falhou', color: 'bg-red-500/20 text-red-400' },
  }

  const config = statusConfig[status] || statusConfig.pending

  return (
    <span className={`px-3 py-1 rounded-full text-xs font-medium ${config.color}`}>
      {config.label}
    </span>
  )
}
