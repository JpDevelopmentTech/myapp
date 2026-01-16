'use client'

import { useState, useEffect } from 'react'

interface Table {
  id: string
  name: string
  hourly_rate: number
  user_id: string
  created_at: string
}

export default function TablesManager() {
  const [tables, setTables] = useState<Table[]>([])
  const [newTableName, setNewTableName] = useState('')
  const [newHourlyRate, setNewHourlyRate] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isCreating, setIsCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingName, setEditingName] = useState('')
  const [editingRate, setEditingRate] = useState('')

  useEffect(() => {
    fetchTables()
  }, [])

  const fetchTables = async () => {
    try {
      setIsLoading(true)
      const response = await fetch('/api/tables')
      const data = await response.json()
      
      if (!response.ok) {
        throw new Error(data.error || 'Error al cargar las mesas')
      }
      
      // Ordenar mesas alfabéticamente
      const sortedTables = (data.tables || []).sort((a: Table, b: Table) => 
        a.name.localeCompare(b.name, 'es', { sensitivity: 'base' })
      )
      setTables(sortedTables)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido')
    } finally {
      setIsLoading(false)
    }
  }

  const createTable = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTableName.trim() || !newHourlyRate) return

    const rate = parseFloat(newHourlyRate)
    if (isNaN(rate) || rate < 0) {
      setError('El precio por minuto debe ser un número válido')
      return
    }

    try {
      setIsCreating(true)
      setError(null)
      
      const response = await fetch('/api/tables', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          name: newTableName.trim(),
          hourly_rate: rate
        })
      })
      
      const data = await response.json()
      
      if (!response.ok) {
        throw new Error(data.error || 'Error al crear la mesa')
      }
      
      // Agregar nueva mesa y reordenar alfabéticamente
      const updatedTables = [data.table, ...tables].sort((a, b) => 
        a.name.localeCompare(b.name, 'es', { sensitivity: 'base' })
      )
      setTables(updatedTables)
      setNewTableName('')
      setNewHourlyRate('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido')
    } finally {
      setIsCreating(false)
    }
  }

  const deleteTable = async (id: string) => {
    if (!confirm('¿Estás seguro de eliminar esta mesa?')) return
    
    try {
      setError(null)
      const response = await fetch(`/api/tables/${id}`, {
        method: 'DELETE'
      })
      
      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Error al eliminar la mesa')
      }
      
      // Mantener orden alfabético después de eliminar
      const updatedTables = tables.filter(t => t.id !== id)
      setTables(updatedTables)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido')
    }
  }

  const startEditing = (table: Table) => {
    setEditingId(table.id)
    setEditingName(table.name)
    setEditingRate(table.hourly_rate.toString())
  }

  const cancelEditing = () => {
    setEditingId(null)
    setEditingName('')
    setEditingRate('')
  }

  const saveEdit = async (id: string) => {
    if (!editingName.trim() || !editingRate) return

    const rate = parseFloat(editingRate)
    if (isNaN(rate) || rate < 0) {
      setError('El precio por minuto debe ser un número válido')
      return
    }

    try {
      setError(null)
      const response = await fetch(`/api/tables/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          name: editingName.trim(),
          hourly_rate: rate
        })
      })
      
      const data = await response.json()
      
      if (!response.ok) {
        throw new Error(data.error || 'Error al actualizar la mesa')
      }
      
      // Actualizar y reordenar alfabéticamente
      const updatedTables = tables.map(t => t.id === id ? data.table : t)
        .sort((a, b) => a.name.localeCompare(b.name, 'es', { sensitivity: 'base' }))
      setTables(updatedTables)
      setEditingId(null)
      setEditingName('')
      setEditingRate('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido')
    }
  }

  return (
    <div className="space-y-6">
      {/* Header with stats */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Todas las mesas</h2>
          <p className="text-sm text-muted mt-0.5">
            {tables.length} {tables.length === 1 ? 'mesa registrada' : 'mesas registradas'}
          </p>
        </div>
      </div>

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

      {/* Create new table form */}
      <form onSubmit={createTable} className="flex gap-3">
        <div className="flex-1 relative">
          <input
            type="text"
            value={newTableName}
            onChange={(e) => setNewTableName(e.target.value)}
            placeholder="Nombre de la mesa..."
            className="w-full px-4 py-3 bg-background border border-border rounded-xl text-foreground placeholder-muted focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all shadow-sm"
          />
        </div>
        <div className="w-48 relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <span className="text-muted">$</span>
          </div>
          <input
            type="number"
            value={newHourlyRate}
            onChange={(e) => setNewHourlyRate(e.target.value)}
            placeholder="Precio/minuto"
            min="0"
            step="100"
            className="w-full pl-7 pr-4 py-3 bg-background border border-border rounded-xl text-foreground placeholder-muted focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all shadow-sm"
          />
        </div>
        <button
          type="submit"
          disabled={isCreating || !newTableName.trim() || !newHourlyRate}
          className="px-6 py-3 bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white font-medium rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shadow-lg shadow-indigo-500/30 hover:shadow-xl hover:shadow-indigo-500/40 hover:-translate-y-0.5 whitespace-nowrap"
        >
          {isCreating ? (
            <>
              <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              Creando...
            </>
          ) : (
            <>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Crear
            </>
          )}
        </button>
      </form>

      {/* Tables list */}
      <div className="space-y-3">
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <div className="flex flex-col items-center gap-3">
              <svg className="animate-spin w-8 h-8 text-indigo-600" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              <p className="text-sm text-muted">Cargando mesas...</p>
            </div>
          </div>
        ) : tables.length === 0 ? (
          <div className="text-center py-16">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gray-50 dark:bg-slate-800 mb-4">
              <svg className="w-8 h-8 text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-foreground mb-2">No hay mesas creadas</h3>
            <p className="text-muted text-sm max-w-sm mx-auto">
              Comienza creando tu primera mesa con su precio por minuto
            </p>
          </div>
        ) : (
          <div className="grid gap-3">
            {tables.map((table, index) => (
              <div
                key={table.id}
                className="group bg-background border border-border rounded-xl p-5 hover:border-indigo-200 dark:hover:border-indigo-800 hover:shadow-md transition-all duration-200 animate-slide-in"
                style={{ animationDelay: `${index * 30}ms` }}
              >
                {editingId === table.id ? (
                  <div className="flex items-center gap-3">
                    <input
                      type="text"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      placeholder="Nombre"
                      className="flex-1 px-3 py-2 bg-card-bg border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') saveEdit(table.id)
                        if (e.key === 'Escape') cancelEditing()
                      }}
                    />
                    <div className="w-40 relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <span className="text-muted text-sm">$</span>
                      </div>
                      <input
                        type="number"
                        value={editingRate}
                        onChange={(e) => setEditingRate(e.target.value)}
                        placeholder="Precio"
                        min="0"
                        step="100"
                        className="w-full pl-7 pr-3 py-2 bg-card-bg border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') saveEdit(table.id)
                          if (e.key === 'Escape') cancelEditing()
                        }}
                      />
                    </div>
                    <button
                      onClick={() => saveEdit(table.id)}
                      className="p-2.5 text-white bg-emerald-500 hover:bg-emerald-600 rounded-lg transition-colors shadow-sm"
                      title="Guardar"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    </button>
                    <button
                      onClick={cancelEditing}
                      className="p-2.5 text-muted hover:text-foreground hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                      title="Cancelar"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-500/30">
                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                        </svg>
                      </div>
                      <div>
                        <h3 className="font-semibold text-foreground text-lg">{table.name}</h3>
                        <div className="flex items-center gap-3 mt-1">
                          <p className="text-sm text-muted flex items-center gap-1.5">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <span className="font-medium text-indigo-600 dark:text-indigo-400">
                              ${table.hourly_rate.toLocaleString()}/min
                            </span>
                          </p>
                          <span className="text-muted">•</span>
                          <p className="text-xs text-muted">
                            {new Date(table.created_at).toLocaleDateString('es-ES', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric'
                            })}
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => startEditing(table)}
                        className="p-2.5 text-muted hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 rounded-lg transition-all"
                        title="Editar"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </button>
                      <button
                        onClick={() => deleteTable(table.id)}
                        className="p-2.5 text-muted hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-all"
                        title="Eliminar"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
