'use client'

import { useState, useEffect } from 'react'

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

export default function TimeTracker() {
  const [tables, setTables] = useState<Table[]>([])
  const [activeSessions, setActiveSessions] = useState<TimeSession[]>([])
  const [completedSessions, setCompletedSessions] = useState<TimeSession[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [elapsedTimes, setElapsedTimes] = useState<Record<string, number>>({})

  useEffect(() => {
    fetchData()
    const interval = setInterval(fetchData, 5000) // Actualizar cada 5 segundos
    return () => clearInterval(interval)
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
      if (activeRes.ok) setActiveSessions(activeData.sessions || [])
      if (completedRes.ok) setCompletedSessions((completedData.sessions || []).slice(0, 10))
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido')
    } finally {
      setIsLoading(false)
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

  const stopSession = async (sessionId: string) => {
    try {
      setError(null)
      const response = await fetch(`/api/time-sessions/${sessionId}`, {
        method: 'PATCH'
      })
      
      const data = await response.json()
      
      if (!response.ok) {
        throw new Error(data.error || 'Error al detener sesión')
      }
      
      // Mostrar resultado
      if (data.calculation) {
        const { durationMinutes, hoursToCharge, totalCost } = data.calculation
        const hours = Math.floor(durationMinutes / 60)
        const minutes = durationMinutes % 60
        
        alert(
          `⏱️ Sesión finalizada\n\n` +
          `Tiempo: ${hours}h ${minutes}m\n` +
          `Horas a cobrar: ${hoursToCharge}h\n` +
          `Total a pagar: $${totalCost.toLocaleString()}`
        )
      }
      
      await fetchData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido')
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
    return tables.filter(t => !activeTableIds.includes(t.id))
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
          <div className="grid gap-4">
            {activeSessions.map((session) => (
              <div
                key={session.id}
                className="bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-950/30 dark:to-purple-950/30 border border-indigo-200 dark:border-indigo-800 rounded-xl p-6"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4 flex-1">
                    <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/30">
                      <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-foreground mb-1">{session.tables.name}</h3>
                      <div className="space-y-1 text-sm">
                        <p className="text-muted">
                          Precio por hora: <span className="font-medium text-foreground">${session.tables.hourly_rate.toLocaleString()}</span>
                        </p>
                        <p className="text-muted">
                          Inicio: <span className="font-medium text-foreground">
                            {new Date(session.start_time).toLocaleTimeString('es-ES')}
                          </span>
                        </p>
                      </div>
                      <div className="mt-3 inline-flex items-center gap-2 bg-white dark:bg-slate-900 px-4 py-2 rounded-lg">
                        <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                        <span className="text-2xl font-mono font-bold text-foreground">
                          {formatElapsedTime(elapsedTimes[session.id] || 0)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => stopSession(session.id)}
                    className="px-5 py-2.5 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white font-medium rounded-xl transition-all duration-200 shadow-lg shadow-red-500/30 hover:shadow-xl hover:shadow-red-500/40 flex items-center gap-2"
                  >
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                      <rect x="6" y="6" width="12" height="12" rx="1" />
                    </svg>
                    Detener
                  </button>
                </div>
              </div>
            ))}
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
                      ${table.hourly_rate.toLocaleString()}/hora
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
          <h2 className="text-xl font-semibold text-foreground mb-4">Historial reciente</h2>
          <div className="space-y-3">
            {completedSessions.map((session) => (
              <div
                key={session.id}
                className="flex items-center justify-between p-4 bg-background border border-border rounded-xl"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-lg bg-gray-50 dark:bg-slate-800 flex items-center justify-center">
                    <svg className="w-5 h-5 text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-medium text-foreground">{session.tables.name}</h3>
                    <p className="text-xs text-muted">
                      {formatDuration(session.duration_minutes || 0)} • {new Date(session.start_time).toLocaleDateString('es-ES')}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold text-foreground">
                    ${(session.total_cost || 0).toLocaleString()}
                  </p>
                  <p className="text-xs text-muted">${session.tables.hourly_rate.toLocaleString()}/h</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

