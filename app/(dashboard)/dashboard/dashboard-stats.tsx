'use client'

import { useState, useEffect } from 'react'

interface DashboardData {
  summary: {
    totalSales: number
    totalExpenses: number
    balance: number
    totalTables: number
    totalProducts: number
    activeSessions: number
    totalSessionsCompleted: number
  }
  topProducts: Array<{
    name: string
    sku: string
    quantity: number
    revenue: number
  }>
  topTables: Array<{
    name: string
    sessions: number
    total_revenue: number
    total_minutes: number
  }>
  lowStockProducts: Array<{
    name: string
    sku: string
    quantity: number
    min_stock: number
  }>
  dailyStats: Array<{
    date: string
    sales: number
    expenses: number
  }>
}

export default function DashboardStats() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [dateRange, setDateRange] = useState('today')
  const [customStartDate, setCustomStartDate] = useState('')
  const [customEndDate, setCustomEndDate] = useState('')

  useEffect(() => {
    fetchStats()
  }, [dateRange, customStartDate, customEndDate])

  const fetchStats = async () => {
    try {
      setIsLoading(true)
      
      let url = '/api/dashboard/stats?'
      
      if (dateRange === 'custom' && customStartDate && customEndDate) {
        url += `start_date=${customStartDate}&end_date=${customEndDate}`
      } else if (dateRange !== 'all') {
        const { start, end } = getDateRange(dateRange)
        url += `start_date=${start}&end_date=${end}`
      }

      const response = await fetch(url)
      const result = await response.json()
      
      if (response.ok) {
        setData(result)
      }
    } catch (error) {
      console.error('Error fetching stats:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const getDateRange = (range: string) => {
    const now = new Date()
    const end = now.toISOString()
    const start = new Date()

    switch (range) {
      case 'today':
        start.setHours(0, 0, 0, 0)
        break
      case 'week':
        start.setDate(start.getDate() - 7)
        break
      case 'month':
        start.setMonth(start.getMonth() - 1)
        break
      case 'year':
        start.setFullYear(start.getFullYear() - 1)
        break
    }

    return { start: start.toISOString(), end }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0
    }).format(amount)
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="flex flex-col items-center gap-3">
          <svg className="animate-spin w-8 h-8 text-indigo-600" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          <p className="text-sm text-muted">Cargando estadísticas...</p>
        </div>
      </div>
    )
  }

  if (!data) return null

  return (
    <div className="space-y-6">
      {/* Date Range Filter */}
      <div className="bg-card-bg border border-border rounded-xl p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1">
            <label className="block text-sm font-medium text-foreground mb-2">
              Rango de fechas
            </label>
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="w-full px-4 py-2.5 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
            >
              <option value="today">Hoy</option>
              <option value="week">Última semana</option>
              <option value="month">Último mes</option>
              <option value="year">Último año</option>
              <option value="custom">Personalizado</option>
              <option value="all">Todo el tiempo</option>
            </select>
          </div>

          {dateRange === 'custom' && (
            <>
              <div className="flex-1">
                <label className="block text-sm font-medium text-foreground mb-2">
                  Fecha inicio
                </label>
                <input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="w-full px-4 py-2.5 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                />
              </div>
              <div className="flex-1">
                <label className="block text-sm font-medium text-foreground mb-2">
                  Fecha fin
                </label>
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="w-full px-4 py-2.5 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                />
              </div>
            </>
          )}
        </div>
      </div>

      {/* Main Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-card-bg border border-border rounded-xl p-6 shadow-md hover:shadow-lg transition-all">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-500/30">
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-muted mb-1">Ingresos</p>
              <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                {formatCurrency(data.summary.totalSales)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-card-bg border border-border rounded-xl p-6 shadow-md hover:shadow-lg transition-all">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-red-500 to-red-600 flex items-center justify-center shadow-lg shadow-red-500/30">
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-muted mb-1">Gastos</p>
              <p className="text-2xl font-bold text-red-600 dark:text-red-400">
                {formatCurrency(data.summary.totalExpenses)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-card-bg border border-border rounded-xl p-6 shadow-md hover:shadow-lg transition-all">
          <div className="flex items-center gap-4">
            <div className={`w-14 h-14 rounded-xl bg-gradient-to-br flex items-center justify-center shadow-lg ${
              data.summary.balance >= 0 
                ? 'from-indigo-500 to-indigo-600 shadow-indigo-500/30' 
                : 'from-amber-500 to-amber-600 shadow-amber-500/30'
            }`}>
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-muted mb-1">Balance</p>
              <p className={`text-2xl font-bold ${
                data.summary.balance >= 0 
                  ? 'text-indigo-600 dark:text-indigo-400' 
                  : 'text-amber-600 dark:text-amber-400'
              }`}>
                {formatCurrency(data.summary.balance)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-card-bg border border-border rounded-xl p-6 shadow-md hover:shadow-lg transition-all">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center shadow-lg shadow-purple-500/30">
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-muted mb-1">Sesiones</p>
              <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                {data.summary.totalSessionsCompleted}
              </p>
              <p className="text-xs text-muted mt-0.5">
                {data.summary.activeSessions} activas
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Charts and Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Products */}
        <div className="bg-card-bg border border-border rounded-xl p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
            <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
            </svg>
            Productos más vendidos
          </h3>
          {data.topProducts.length === 0 ? (
            <p className="text-muted text-sm text-center py-8">No hay ventas de productos en este período</p>
          ) : (
            <div className="space-y-3">
              {data.topProducts.map((product, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-background rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-950/30 flex items-center justify-center">
                      <span className="text-sm font-bold text-indigo-600 dark:text-indigo-400">
                        {index + 1}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium text-foreground">{product.name}</p>
                      <p className="text-xs text-muted">{product.quantity} unidades</p>
                    </div>
                  </div>
                  <p className="font-semibold text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(product.revenue)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top Tables */}
        <div className="bg-card-bg border border-border rounded-xl p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
            <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
            Mesas más rentables
          </h3>
          {data.topTables.length === 0 ? (
            <p className="text-muted text-sm text-center py-8">No hay sesiones completadas en este período</p>
          ) : (
            <div className="space-y-3">
              {data.topTables.map((table, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-background rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-purple-100 dark:bg-purple-950/30 flex items-center justify-center">
                      <span className="text-sm font-bold text-purple-600 dark:text-purple-400">
                        {index + 1}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium text-foreground">{table.name}</p>
                      <p className="text-xs text-muted">
                        {table.sessions} sesiones • {Math.floor(table.total_minutes / 60)}h {table.total_minutes % 60}m
                      </p>
                    </div>
                  </div>
                  <p className="font-semibold text-purple-600 dark:text-purple-400">
                    {formatCurrency(table.total_revenue)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Low Stock Alert */}
      {data.lowStockProducts.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl p-6">
          <h3 className="text-lg font-semibold text-amber-900 dark:text-amber-100 mb-4 flex items-center gap-2">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            ⚠️ Productos con stock bajo
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {data.lowStockProducts.map((product, index) => (
              <div key={index} className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-amber-200 dark:border-amber-800">
                <p className="font-medium text-foreground">{product.name}</p>
                <p className="text-sm text-muted mt-1">
                  Stock: <span className="font-semibold text-amber-600 dark:text-amber-400">{product.quantity}</span> / Mínimo: {product.min_stock}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Daily Stats */}
      {data.dailyStats.length > 0 && (
        <div className="bg-card-bg border border-border rounded-xl p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-foreground mb-4">Ventas diarias</h3>
          <div className="space-y-2">
            {data.dailyStats.map((day, index) => {
              const maxValue = Math.max(...data.dailyStats.map(d => Math.max(d.sales, d.expenses)))
              const salesWidth = (day.sales / maxValue) * 100
              const expensesWidth = (day.expenses / maxValue) * 100

              return (
                <div key={index}>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="text-muted">
                      {new Date(day.date).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })}
                    </span>
                    <div className="flex gap-4">
                      <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                        {formatCurrency(day.sales)}
                      </span>
                      <span className="text-red-600 dark:text-red-400 font-medium">
                        {formatCurrency(day.expenses)}
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-1 h-6">
                    <div 
                      className="bg-emerald-500 rounded transition-all duration-300"
                      style={{ width: `${salesWidth}%` }}
                    />
                    <div 
                      className="bg-red-500 rounded transition-all duration-300"
                      style={{ width: `${expensesWidth}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
          <div className="flex items-center justify-center gap-6 mt-4 pt-4 border-t border-border">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-emerald-500" />
              <span className="text-sm text-muted">Ingresos</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-red-500" />
              <span className="text-sm text-muted">Gastos</span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

