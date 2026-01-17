'use client'

import { useState, useEffect } from 'react'
import ConsumptionForm from './consumption-form'

interface Table {
  id: string
  name: string
  hourly_rate: number
}

interface TimeSession {
  id: string
  table_id: string
  start_time: string
  end_time: string | null
  duration_minutes: number | null
  total_cost: number | null
  tables: Table
}

interface Consumption {
  id: string
  type: string
  concept: string | null
  quantity: number
  unit_price: number
  total_amount: number
  created_at: string
  inventory?: {
    name: string
  }
}

interface GroupedConsumption {
  name: string
  totalQuantity: number
  totalAmount: number
  items: Consumption[]
}

export default function TimeTracker() {
  const [tables, setTables] = useState<Table[]>([])
  const [activeSessions, setActiveSessions] = useState<TimeSession[]>([])
  const [completedSessions, setCompletedSessions] = useState<TimeSession[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [elapsedTimes, setElapsedTimes] = useState<Record<string, number>>({})
  const [showConfirmModal, setShowConfirmModal] = useState(false)
  const [sessionToStop, setSessionToStop] = useState<TimeSession | null>(null)
  const [showConsumptionForm, setShowConsumptionForm] = useState(false)
  const [selectedSessionForConsumption, setSelectedSessionForConsumption] = useState<TimeSession | null>(null)
  const [consumptionsByTable, setConsumptionsByTable] = useState<Record<string, Consumption[]>>({})
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [selectedSessionForDetail, setSelectedSessionForDetail] = useState<TimeSession | null>(null)
  const [editingConsumption, setEditingConsumption] = useState<Consumption | null>(null)
  const [editFormData, setEditFormData] = useState({ quantity: 0, unit_price: 0 })
  useEffect(() => {
    fetchData()
    const interval = setInterval(() => {
      fetchData()
    }, 5000) // Actualizar cada 5 segundos
    return () => clearInterval(interval)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Actualizar tiempos transcurridos cada segundo
  useEffect(() => {
    const interval = setInterval(() => {
      const newElapsedTimes: Record<string, number> = {}
      activeSessions.forEach(session => {
        const start = new Date(session.start_time).getTime()
        const now = Date.now()
        newElapsedTimes[session.id] = Math.floor((now - start) / 1000)
      })
      setElapsedTimes(newElapsedTimes)
    }, 1000)
    return () => clearInterval(interval)
  }, [activeSessions])

  const fetchData = async () => {
    try {
      setIsLoading(true)
      
      // Fetch tables
      const tablesRes = await fetch('/api/tables')
      const tablesData = await tablesRes.json()
      
      // Fetch active sessions
      const activeRes = await fetch('/api/time-sessions?status=active')
      const activeData = await activeRes.json()
      
      // Fetch completed sessions (últimas 10)
      const completedRes = await fetch('/api/time-sessions?status=completed')
      const completedData = await completedRes.json()
      
      if (tablesRes.ok) setTables(tablesData.tables || [])
      if (activeRes.ok) {
        const sessions = activeData.sessions || []
        setActiveSessions(sessions)
        
        // Fetch consumptions for each active table
        if (sessions.length > 0) {
          await fetchConsumptions(sessions)
        }
      }
      if (completedRes.ok) setCompletedSessions((completedData.sessions || []).slice(0, 10))
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido')
    } finally {
      setIsLoading(false)
    }
  }

  const fetchConsumptions = async (sessions: TimeSession[]) => {
    try {
      const consumptionsMap: Record<string, Consumption[]> = {}
      
      // Fetch expenses for all active tables
      const expensesRes = await fetch('/api/expenses')
      const expensesData = await expensesRes.json()
      
      if (expensesRes.ok && expensesData.expenses) {
        // Group consumptions by table_id for active sessions only
        sessions.forEach(session => {
          const tableConsumptions = expensesData.expenses.filter(
            (expense: Consumption & { table_id: string | null }) => 
              expense.table_id === session.table_id && 
              expense.type === 'sale' &&
              new Date(expense.created_at) >= new Date(session.start_time)
          )
          consumptionsMap[session.table_id] = tableConsumptions
        })
      }
      
      setConsumptionsByTable(consumptionsMap)
    } catch (err) {
      console.error('Error fetching consumptions:', err)
    }
  }

  const startSession = async (tableId: string) => {
    try {
      setError(null)
      const response = await fetch('/api/time-sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ table_id: tableId })
      })
      
      const data = await response.json()
      
      if (!response.ok) {
        throw new Error(data.error || 'Error al iniciar sesión')
      }
      
      await fetchData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido')
    }
  }

  const handleStopClick = (session: TimeSession) => {
    setSessionToStop(session)
    setShowConfirmModal(true)
  }

  const cancelStop = () => {
    setShowConfirmModal(false)
    setSessionToStop(null)
  }

  const handleAddConsumption = (session: TimeSession) => {
    setSelectedSessionForConsumption(session)
    setShowConsumptionForm(true)
  }

  const handleConsumptionSuccess = async () => {
    setShowConsumptionForm(false)
    setSelectedSessionForConsumption(null)
    // Recargar datos para actualizar consumos
    await fetchData()
    // Opcional: mostrar mensaje de éxito
    alert('✅ Consumo agregado exitosamente')
  }

  const handleConsumptionClose = () => {
    setShowConsumptionForm(false)
    setSelectedSessionForConsumption(null)
  }

  const deleteSession = async (sessionId: string) => {
    if (!confirm('¿Estás seguro de eliminar esta sesión del historial?')) {
      return
    }

    try {
      setError(null)
      const response = await fetch(`/api/time-sessions/${sessionId}`, {
        method: 'DELETE'
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Error al eliminar sesión')
      }

      await fetchData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido')
    }
  }

  const clearHistory = async () => {
    if (!confirm('¿Estás seguro de eliminar TODO el historial de sesiones? Esta acción no se puede deshacer.')) {
      return
    }

    try {
      setError(null)
      const deletePromises = completedSessions.map(session =>
        fetch(`/api/time-sessions/${session.id}`, { method: 'DELETE' })
      )

      await Promise.all(deletePromises)
      await fetchData()
      alert('✅ Historial eliminado exitosamente')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al eliminar historial')
    }
  }

  const confirmStop = async () => {
    if (!sessionToStop) return

    try {
      setError(null)
      setShowConfirmModal(false)
      
      const response = await fetch(`/api/time-sessions/${sessionToStop.id}`, {
        method: 'PATCH'
      })
      
      const data = await response.json()
      
      if (!response.ok) {
        throw new Error(data.error || 'Error al detener sesión')
      }
      
      // Calcular total de consumos
      const consumptions = consumptionsByTable[sessionToStop.table_id] || []
      const totalConsumptions = consumptions.reduce((sum, c) => sum + c.total_amount, 0)
      
      // Mostrar resultado con desglose completo
      if (data.calculation) {
        const { durationMinutes, minutesToCharge, totalCost } = data.calculation
        const hours = Math.floor(durationMinutes / 60)
        const minutes = durationMinutes % 60
        const grandTotal = totalCost + totalConsumptions
        
        alert(
          `✅ CUENTA FINAL - ${sessionToStop.tables.name}\n\n` +
          `⏱️ TIEMPO DE MESA:\n` +
          `   Duración: ${hours}h ${minutes}m (${durationMinutes} min)\n` +
          `   Minutos cobrados: ${minutesToCharge} min\n` +
          `   Subtotal tiempo: $${totalCost.toLocaleString()}\n\n` +
          `🍽️ CONSUMOS:\n` +
          `   ${consumptions.length} item(s)\n` +
          `   Subtotal consumos: $${totalConsumptions.toLocaleString()}\n\n` +
          `💰 TOTAL A PAGAR: $${grandTotal.toLocaleString()}`
        )
      }
      
      await fetchData()
      setSessionToStop(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido')
      setSessionToStop(null)
    }
  }

  const formatElapsedTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }
  

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    return `${hours}h ${mins}m`
  }

  const getAvailableTables = () => {
    const activeTableIds = activeSessions.map(s => s.table_id)
    return tables
      .filter(t => !activeTableIds.includes(t.id))
      .sort((a, b) => a.name.localeCompare(b.name, 'es', { sensitivity: 'base' }))
  }

  const groupConsumptions = (consumptions: Consumption[]): GroupedConsumption[] => {
    const grouped: Record<string, GroupedConsumption> = {}
    
    consumptions.forEach(consumption => {
      const name = consumption.inventory?.name || consumption.concept || 'Sin nombre'
      
      if (!grouped[name]) {
        grouped[name] = {
          name,
          totalQuantity: 0,
          totalAmount: 0,
          items: []
        }
      }
      
      grouped[name].totalQuantity += consumption.quantity
      grouped[name].totalAmount += consumption.total_amount
      grouped[name].items.push(consumption)
    })
    
    return Object.values(grouped)
  }

  const handleViewDetails = (session: TimeSession) => {
    setSelectedSessionForDetail(session)
    setShowDetailModal(true)
  }

  const handleEditConsumption = (consumption: Consumption) => {
    setEditingConsumption(consumption)
    setEditFormData({
      quantity: consumption.quantity,
      unit_price: consumption.unit_price
    })
  }

  const handleSaveEdit = async () => {
    if (!editingConsumption) return

    // Validaciones
    if (editFormData.quantity <= 0) {
      alert('❌ La cantidad debe ser mayor a 0')
      return
    }

    if (editFormData.unit_price < 0) {
      alert('❌ El precio unitario debe ser mayor o igual a 0')
      return
    }

    try {
      console.log('🔄 Updating consumption:', {
        id: editingConsumption.id,
        oldQuantity: editingConsumption.quantity,
        newQuantity: editFormData.quantity,
        oldPrice: editingConsumption.unit_price,
        newPrice: editFormData.unit_price
      })
      
      const response = await fetch(`/api/expenses/${editingConsumption.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          quantity: editFormData.quantity,
          unit_price: editFormData.unit_price
        })
      })

      const data = await response.json()
      console.log('✅ Update response:', response.status, data)

      if (!response.ok) {
        console.error('❌ Error response:', data)
        throw new Error(data.error || 'Error al actualizar')
      }

      // Limpiar estado de edición
      setEditingConsumption(null)
      setEditFormData({ quantity: 0, unit_price: 0 })
      
      // Recargar datos
      console.log('🔄 Reloading data...')
      await fetchData()
      console.log('✅ Data reloaded')
      
      // Mostrar mensaje de éxito
      alert('✅ Consumo actualizado exitosamente')
    } catch (err) {
      console.error('❌ Error updating consumption:', err)
      alert('❌ ' + (err instanceof Error ? err.message : 'Error al actualizar consumo'))
    }
  }

  const handleCancelEdit = () => {
    setEditingConsumption(null)
    setEditFormData({ quantity: 0, unit_price: 0 })
  }

  if (isLoading && tables.length === 0) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="flex flex-col items-center gap-3">
          <svg className="animate-spin w-8 h-8 text-indigo-600" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          <p className="text-sm text-muted">Cargando...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Consumption Form Modal */}
      {showConsumptionForm && selectedSessionForConsumption && (
        <ConsumptionForm
          tableId={selectedSessionForConsumption.table_id}
          tableName={selectedSessionForConsumption.tables.name}
          onClose={handleConsumptionClose}
          onSuccess={handleConsumptionSuccess}
        />
      )}

      {/* Confirmation Modal */}
      {showConfirmModal && sessionToStop && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-card-bg border border-border rounded-2xl shadow-2xl max-w-lg w-full p-6 animate-scale-in max-h-[90vh] overflow-y-auto">
            <div className="flex items-start gap-4 mb-6">
              <div className="w-12 h-12 rounded-xl bg-amber-100 dark:bg-amber-950/30 flex items-center justify-center flex-shrink-0">
                <svg className="w-6 h-6 text-amber-600 dark:text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-semibold text-foreground mb-2">
                  ¿Cerrar cuenta?
                </h3>
                <p className="text-muted text-sm mb-4">
                  Resumen de la cuenta de <span className="font-semibold text-foreground">{sessionToStop.tables.name}</span>
                </p>
                
                {/* Tiempo de mesa */}
                <div className="bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 rounded-lg p-3 mb-3">
                  <div className="flex items-center gap-2 mb-2">
                    <svg className="w-4 h-4 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">Tiempo de mesa</span>
                  </div>
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted">Tiempo transcurrido:</span>
                      <span className="font-mono font-semibold text-foreground">
                        {formatElapsedTime(elapsedTimes[sessionToStop.id] || 0)}
                      </span>
                    </div>
                  <div className="flex justify-between">
                    <span className="text-muted">Tarifa por minuto:</span>
                    <span className="font-semibold text-foreground">
                      ${sessionToStop.tables.hourly_rate.toLocaleString()}
                    </span>
                  </div>
                  </div>
                </div>

                {/* Consumos */}
                {consumptionsByTable[sessionToStop.table_id] && consumptionsByTable[sessionToStop.table_id].length > 0 && (
                  <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-lg p-3 mb-3">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <svg className="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                        </svg>
                        <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                          Consumos ({consumptionsByTable[sessionToStop.table_id].length})
                        </span>
                      </div>
                      <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                        ${consumptionsByTable[sessionToStop.table_id].reduce((sum, c) => sum + c.total_amount, 0).toLocaleString()}
                      </span>
                    </div>
                    <div className="space-y-1 text-xs max-h-32 overflow-y-auto">
                      {consumptionsByTable[sessionToStop.table_id].map((consumption) => (
                        <div key={consumption.id} className="flex justify-between text-muted">
                          <span className="truncate mr-2">
                            {consumption.quantity}× {consumption.inventory?.name || consumption.concept}
                          </span>
                          <span className="font-medium text-foreground whitespace-nowrap">
                            ${consumption.total_amount.toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Total estimado */}
                <div className="bg-background border-2 border-indigo-500 rounded-lg p-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-semibold text-muted">Total estimado:</span>
                  <span className="text-xl font-bold text-indigo-600 dark:text-indigo-400">
                    $
                    {(
                      Math.ceil((elapsedTimes[sessionToStop.id] || 0) / 60) * sessionToStop.tables.hourly_rate +
                      (consumptionsByTable[sessionToStop.table_id]?.reduce((sum, c) => sum + c.total_amount, 0) || 0)
                    ).toLocaleString()}
                  </span>
                  </div>
                  <p className="text-xs text-muted mt-1">El monto final puede variar según el redondeo de tiempo</p>
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={cancelStop}
                className="flex-1 px-4 py-2.5 bg-background hover:bg-gray-100 dark:hover:bg-slate-800 border border-border text-foreground font-medium rounded-xl transition-all duration-200"
              >
                Cancelar
              </button>
              <button
                onClick={confirmStop}
                className="flex-1 px-4 py-2.5 bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white font-medium rounded-xl transition-all duration-200 shadow-lg shadow-indigo-500/30 hover:shadow-xl hover:shadow-indigo-500/40"
              >
                Cerrar cuenta
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Error message */}
      {error && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 text-sm flex items-center gap-3 animate-slide-in">
          <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span className="flex-1">{error}</span>
          <button onClick={() => setError(null)} className="hover:text-red-500 transition-colors">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      {/* Active Sessions */}
      <div className="bg-card-bg border border-border rounded-2xl p-6 shadow-md">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-semibold text-foreground">Sesiones activas</h2>
            <p className="text-sm text-muted mt-1">
              {activeSessions.length} {activeSessions.length === 1 ? 'mesa en uso' : 'mesas en uso'}
            </p>
          </div>
        </div>

        {activeSessions.length === 0 ? (
          <div className="text-center py-12">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gray-50 dark:bg-slate-800 mb-4">
              <svg className="w-8 h-8 text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <p className="text-muted">No hay sesiones activas</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeSessions.map((session) => {
              const groupedConsumptions = consumptionsByTable[session.table_id] 
                ? groupConsumptions(consumptionsByTable[session.table_id])
                : []
              const totalConsumptions = consumptionsByTable[session.table_id]?.reduce((sum, c) => sum + c.total_amount, 0) || 0

              return (
                <div
                  key={session.id}
                  className="bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-indigo-950/30 dark:to-purple-950/30 border border-indigo-200 dark:border-indigo-800 rounded-xl p-5 flex flex-col"
                >
                  {/* Header */}
                  <div className="flex items-start gap-3 mb-4">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/30 flex-shrink-0">
                      <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg font-semibold text-foreground mb-1 truncate">{session.tables.name}</h3>
                      <p className="text-xs text-muted">
                        ${session.tables.hourly_rate.toLocaleString()}/min
                      </p>
                    </div>
                  </div>

                  {/* Timer */}
                  <div className="mb-4 bg-white dark:bg-slate-900 px-4 py-3 rounded-lg">
                    <div className="flex items-center justify-center gap-2">
                      <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                      <span className="text-2xl font-mono font-bold text-foreground">
                        {formatElapsedTime(elapsedTimes[session.id] || 0)}
                      </span>
                    </div>
                  </div>

                  {/* Consumos agrupados */}
                  {groupedConsumptions.length > 0 && (
                    <div className="mb-4 flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="text-sm font-semibold text-foreground flex items-center gap-1">
                          <svg className="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                          </svg>
                          Consumos
                        </h4>
                        <button
                          onClick={() => handleViewDetails(session)}
                          className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                          Ver detalle
                        </button>
                      </div>
                      <div className="space-y-1.5 max-h-32 overflow-y-auto">
                        {groupedConsumptions.map((group, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between p-2 bg-white dark:bg-slate-900 rounded-lg text-sm"
                          >
                            <div className="flex items-center gap-2 flex-1 min-w-0">
                              <span className="font-medium text-emerald-600 dark:text-emerald-400 text-lg">
                                {group.totalQuantity}
                              </span>
                              <span className="text-foreground truncate">{group.name}</span>
                            </div>
                            <span className="font-semibold text-emerald-600 dark:text-emerald-400 ml-2">
                              ${group.totalAmount.toLocaleString()}
                            </span>
                          </div>
                        ))}
                      </div>
                      <div className="mt-2 pt-2 border-t border-indigo-200 dark:border-indigo-800">
                        <div className="flex justify-between text-sm">
                          <span className="font-semibold text-foreground">Total consumos:</span>
                          <span className="font-bold text-emerald-600 dark:text-emerald-400">
                            ${totalConsumptions.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex flex-col gap-2 mt-auto">
                    <button
                      onClick={() => handleAddConsumption(session)}
                      className="w-full px-4 py-2.5 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-medium rounded-xl transition-all duration-200 shadow-lg shadow-emerald-500/30 hover:shadow-xl hover:shadow-emerald-500/40 flex items-center justify-center gap-2"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                      Agregar consumo
                    </button>
                    <button
                      onClick={() => handleStopClick(session)}
                      className="w-full px-4 py-2.5 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white font-medium rounded-xl transition-all duration-200 shadow-lg shadow-red-500/30 hover:shadow-xl hover:shadow-red-500/40 flex items-center justify-center gap-2"
                    >
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                        <rect x="6" y="6" width="12" height="12" rx="1" />
                      </svg>
                      Detener
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Start New Session */}
      <div className="bg-card-bg border border-border rounded-2xl p-6 shadow-md">
        <h2 className="text-xl font-semibold text-foreground mb-4">Iniciar nueva sesión</h2>
        
        {getAvailableTables().length === 0 ? (
          <div className="text-center py-8">
            <p className="text-muted">
              {tables.length === 0 
                ? 'No tienes mesas creadas. Ve al módulo de Mesas para crear una.'
                : 'Todas las mesas están en uso.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {getAvailableTables().map((table) => (
              <button
                key={table.id}
                onClick={() => startSession(table.id)}
                className="group text-left p-5 bg-background border border-border hover:border-indigo-200 dark:hover:border-indigo-800 rounded-xl transition-all duration-200 hover:shadow-md"
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-indigo-50 dark:bg-indigo-950/30 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <svg className="w-5 h-5 text-indigo-600 dark:text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-foreground group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                      {table.name}
                    </h3>
                    <p className="text-sm text-muted mt-0.5">
                      ${table.hourly_rate.toLocaleString()}/min
                    </p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Completed Sessions */}
      {completedSessions.length > 0 && (
        <div className="bg-card-bg border border-border rounded-2xl p-6 shadow-md">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-foreground">Historial reciente</h2>
            <button
              onClick={clearHistory}
              className="px-4 py-2 text-sm bg-red-50 dark:bg-red-950/30 hover:bg-red-100 dark:hover:bg-red-950/50 text-red-600 dark:text-red-400 font-medium rounded-lg transition-all duration-200 flex items-center gap-2 border border-red-200 dark:border-red-800"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              Limpiar historial
            </button>
          </div>
          <div className="space-y-3">
            {completedSessions.map((session) => (
              <div
                key={session.id}
                className="flex items-center justify-between p-4 bg-background border border-border rounded-xl group"
              >
                <div className="flex items-center gap-4 flex-1">
                  <div className="w-10 h-10 rounded-lg bg-gray-50 dark:bg-slate-800 flex items-center justify-center">
                    <svg className="w-5 h-5 text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <h3 className="font-medium text-foreground">{session.tables.name}</h3>
                    <p className="text-xs text-muted">
                      {formatDuration(session.duration_minutes || 0)} • {new Date(session.start_time).toLocaleDateString('es-ES')}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="text-lg font-bold text-foreground">
                      ${(session.total_cost || 0).toLocaleString()}
                    </p>
                    <p className="text-xs text-muted">${session.tables.hourly_rate.toLocaleString()}/min</p>
                  </div>
                  <button
                    onClick={() => deleteSession(session.id)}
                    className="opacity-0 group-hover:opacity-100 p-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-all duration-200"
                    title="Eliminar sesión"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {showDetailModal && selectedSessionForDetail && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-card-bg border border-border rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden animate-scale-in">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-border bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-950/30 dark:to-purple-950/30">
              <div>
                <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
                  <svg className="w-6 h-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                  Detalle de consumos
                </h2>
                <p className="text-sm text-muted mt-1">
                  Mesa: <span className="font-semibold text-foreground">{selectedSessionForDetail.tables.name}</span>
                </p>
              </div>
              <button
                onClick={() => setShowDetailModal(false)}
                className="p-2 text-muted hover:text-foreground hover:bg-white dark:hover:bg-slate-800 rounded-lg transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Content */}
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-180px)]">
              {consumptionsByTable[selectedSessionForDetail.table_id] && consumptionsByTable[selectedSessionForDetail.table_id].length > 0 ? (
                <div className="space-y-3">
                  {consumptionsByTable[selectedSessionForDetail.table_id].map((consumption) => (
                    <div
                      key={consumption.id}
                      className="flex items-start justify-between p-4 bg-background border border-border rounded-xl hover:border-indigo-200 dark:hover:border-indigo-800 transition-colors"
                    >
                      {editingConsumption?.id === consumption.id ? (
                        // Edit mode
                        <div className="flex-1 space-y-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-lg bg-emerald-100 dark:bg-emerald-950/30 flex items-center justify-center flex-shrink-0">
                              <svg className="w-5 h-5 text-emerald-600 dark:text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                              </svg>
                            </div>
                            <div className="flex-1">
                              <p className="font-medium text-foreground">
                                {consumption.inventory?.name || consumption.concept}
                              </p>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-3 ml-13">
                            <div>
                              <label className="block text-xs font-medium text-muted mb-1">Cantidad</label>
                              <input
                                type="number"
                                min="1"
                                value={editFormData.quantity}
                                onChange={(e) => {
                                  const val = parseInt(e.target.value)
                                  setEditFormData(prev => ({ ...prev, quantity: isNaN(val) ? 1 : val }))
                                }}
                                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-muted mb-1">Precio unitario</label>
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={editFormData.unit_price}
                                onChange={(e) => {
                                  const val = parseFloat(e.target.value)
                                  setEditFormData(prev => ({ ...prev, unit_price: isNaN(val) ? 0 : val }))
                                }}
                                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500"
                              />
                            </div>
                          </div>
                          <div className="flex items-center justify-between ml-13">
                            <p className="text-sm text-muted">
                              Total: <span className="font-bold text-foreground">${(editFormData.quantity * editFormData.unit_price).toLocaleString()}</span>
                            </p>
                            <div className="flex gap-2">
                              <button
                                onClick={handleCancelEdit}
                                className="px-3 py-1.5 bg-background hover:bg-gray-100 dark:hover:bg-slate-800 border border-border text-foreground text-sm font-medium rounded-lg transition-all"
                              >
                                Cancelar
                              </button>
                              <button
                                onClick={handleSaveEdit}
                                className="px-3 py-1.5 bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white text-sm font-medium rounded-lg transition-all"
                              >
                                Guardar
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        // View mode
                        <>
                          <div className="flex items-start gap-3 flex-1">
                            <div className="w-10 h-10 rounded-lg bg-emerald-100 dark:bg-emerald-950/30 flex items-center justify-center flex-shrink-0">
                              <svg className="w-5 h-5 text-emerald-600 dark:text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                              </svg>
                            </div>
                            <div className="flex-1">
                              <p className="font-medium text-foreground">
                                {consumption.inventory?.name || consumption.concept}
                              </p>
                              <p className="text-sm text-muted mt-1">
                                {consumption.quantity} × ${consumption.unit_price.toLocaleString()}
                              </p>
                              <p className="text-xs text-muted mt-1">
                                {new Date(consumption.created_at).toLocaleString('es-ES')}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="text-right">
                              <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                                ${consumption.total_amount.toLocaleString()}
                              </p>
                            </div>
                            <button
                              onClick={() => handleEditConsumption(consumption)}
                              className="p-2 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 rounded-lg transition-all"
                              title="Editar consumo"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                              </svg>
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                  <div className="mt-4 pt-4 border-t border-border">
                    <div className="flex justify-between items-center text-lg">
                      <span className="font-semibold text-foreground">Total de consumos:</span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                        ${consumptionsByTable[selectedSessionForDetail.table_id].reduce((sum, c) => sum + c.total_amount, 0).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gray-50 dark:bg-slate-800 mb-4">
                    <svg className="w-8 h-8 text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                  </div>
                  <p className="text-muted">No hay consumos registrados</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

