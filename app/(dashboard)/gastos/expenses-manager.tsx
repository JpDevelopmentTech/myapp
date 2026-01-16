'use client'

import { useState, useEffect } from 'react'
import ExpenseForm from './expense-form'

interface Table {
  id: string
  name: string
}

interface Product {
  id: string
  name: string
  sku: string
}

interface Expense {
  id: string
  type: 'expense' | 'sale'
  concept: string | null
  product_id: string | null
  quantity: number
  unit_price: number
  total_amount: number
  table_id: string | null
  notes: string | null
  created_at: string
  tables: Table | null
  inventory: Product | null
}

export default function ExpensesManager() {
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [filteredExpenses, setFilteredExpenses] = useState<Expense[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  
  // Filtros
  const [typeFilter, setTypeFilter] = useState<'all' | 'expense' | 'sale'>('all')
  const [dateFilter, setDateFilter] = useState('today')

  useEffect(() => {
    fetchExpenses()
  }, [])

  useEffect(() => {
    filterExpenses()
  }, [expenses, typeFilter, dateFilter])

  const fetchExpenses = async () => {
    try {
      setIsLoading(true)
      const response = await fetch('/api/expenses')
      const data = await response.json()
      
      if (!response.ok) {
        throw new Error(data.error || 'Error al cargar gastos')
      }
      
      setExpenses(data.expenses || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido')
    } finally {
      setIsLoading(false)
    }
  }

  const filterExpenses = () => {
    let filtered = [...expenses]

    // Filtro por tipo
    if (typeFilter !== 'all') {
      filtered = filtered.filter(e => e.type === typeFilter)
    }

    // Filtro por fecha
    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    
    if (dateFilter === 'today') {
      filtered = filtered.filter(e => new Date(e.created_at) >= today)
    } else if (dateFilter === 'week') {
      const weekAgo = new Date(today)
      weekAgo.setDate(weekAgo.getDate() - 7)
      filtered = filtered.filter(e => new Date(e.created_at) >= weekAgo)
    } else if (dateFilter === 'month') {
      const monthAgo = new Date(today)
      monthAgo.setMonth(monthAgo.getMonth() - 1)
      filtered = filtered.filter(e => new Date(e.created_at) >= monthAgo)
    }

    setFilteredExpenses(filtered)
  }

  const deleteExpense = async (id: string) => {
    if (!confirm('¿Estás seguro de eliminar este registro?')) return
    
    try {
      setError(null)
      const response = await fetch(`/api/expenses/${id}`, {
        method: 'DELETE'
      })
      
      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Error al eliminar')
      }
      
      setExpenses(expenses.filter(e => e.id !== id))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido')
    }
  }

  const handleFormSuccess = () => {
    setShowForm(false)
    fetchExpenses()
  }

  const getTotalExpenses = () => {
    return filteredExpenses
      .filter(e => e.type === 'expense')
      .reduce((sum, e) => sum + e.total_amount, 0)
  }

  const getTotalSales = () => {
    return filteredExpenses
      .filter(e => e.type === 'sale')
      .reduce((sum, e) => sum + e.total_amount, 0)
  }

  const getBalance = () => {
    return getTotalSales() - getTotalExpenses()
  }

  if (isLoading && expenses.length === 0) {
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

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-card-bg border border-border rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 flex items-center justify-center">
              <svg className="w-6 h-6 text-emerald-600 dark:text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-muted">Ingresos</p>
              <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                ${getTotalSales().toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-card-bg border border-border rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-red-50 dark:bg-red-950/30 flex items-center justify-center">
              <svg className="w-6 h-6 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-muted">Gastos</p>
              <p className="text-2xl font-bold text-red-600 dark:text-red-400">
                ${getTotalExpenses().toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-card-bg border border-border rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
              getBalance() >= 0 
                ? 'bg-indigo-50 dark:bg-indigo-950/30' 
                : 'bg-amber-50 dark:bg-amber-950/30'
            }`}>
              <svg className={`w-6 h-6 ${
                getBalance() >= 0 
                  ? 'text-indigo-600 dark:text-indigo-400' 
                  : 'text-amber-600 dark:text-amber-400'
              }`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-muted">Balance</p>
              <p className={`text-2xl font-bold ${
                getBalance() >= 0 
                  ? 'text-indigo-600 dark:text-indigo-400' 
                  : 'text-amber-600 dark:text-amber-400'
              }`}>
                ${getBalance().toLocaleString()}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters and Actions */}
      <div className="bg-card-bg border border-border rounded-xl p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row gap-4">
          {/* Type Filter */}
          <select
            value={typeFilter}
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            onChange={(e) => setTypeFilter(e.target.value as any)}
            className="px-4 py-2.5 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
          >
            <option value="all">Todos</option>
            <option value="sale">Ventas</option>
            <option value="expense">Gastos</option>
          </select>

          {/* Date Filter */}
          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="px-4 py-2.5 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
          >
            <option value="today">Hoy</option>
            <option value="week">Última semana</option>
            <option value="month">Último mes</option>
            <option value="all">Todo el tiempo</option>
          </select>

          <div className="flex-1"></div>

          {/* Add Button */}
          <button
            onClick={() => setShowForm(true)}
            className="px-5 py-2.5 bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white font-medium rounded-lg transition-all duration-200 shadow-lg shadow-indigo-500/30 hover:shadow-xl hover:shadow-indigo-500/40 flex items-center gap-2 whitespace-nowrap"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Nuevo registro
          </button>
        </div>

        {/* Results count */}
        <div className="mt-4 text-sm text-muted">
          Mostrando {filteredExpenses.length} registros
        </div>
      </div>

      {/* Expense Form Modal */}
      {showForm && (
        <ExpenseForm
          onClose={() => setShowForm(false)}
          onSuccess={handleFormSuccess}
        />
      )}

      {/* Expenses List */}
      {filteredExpenses.length === 0 ? (
        <div className="bg-card-bg border border-border rounded-xl p-12 shadow-sm text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gray-50 dark:bg-slate-800 mb-4">
            <svg className="w-8 h-8 text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-foreground mb-2">
            {expenses.length === 0 ? 'No hay registros' : 'No se encontraron registros'}
          </h3>
          <p className="text-muted text-sm max-w-sm mx-auto">
            {expenses.length === 0 
              ? 'Comienza registrando tu primer gasto o venta'
              : 'Intenta ajustar los filtros de búsqueda'}
          </p>
        </div>
      ) : (
        <div className="bg-card-bg border border-border rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-slate-800/50 border-b border-border">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-muted uppercase tracking-wider">Fecha</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-muted uppercase tracking-wider">Tipo</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-muted uppercase tracking-wider">Concepto/Producto</th>
                  <th className="px-6 py-4 text-center text-xs font-semibold text-muted uppercase tracking-wider">Cantidad</th>
                  <th className="px-6 py-4 text-right text-xs font-semibold text-muted uppercase tracking-wider">P. Unitario</th>
                  <th className="px-6 py-4 text-right text-xs font-semibold text-muted uppercase tracking-wider">Total</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-muted uppercase tracking-wider">Mesa</th>
                  <th className="px-6 py-4 text-right text-xs font-semibold text-muted uppercase tracking-wider">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredExpenses.map((expense, index) => (
                  <tr 
                    key={expense.id} 
                    className="hover:bg-gray-50 dark:hover:bg-slate-800/30 transition-colors animate-slide-in"
                    style={{ animationDelay: `${index * 20}ms` }}
                  >
                    <td className="px-6 py-4 text-sm text-muted">
                      {new Date(expense.created_at).toLocaleString('es-ES', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                        expense.type === 'sale'
                          ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400'
                          : 'bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-400'
                      }`}>
                        {expense.type === 'sale' ? 'Venta' : 'Gasto'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <p className="font-medium text-foreground">
                          {expense.inventory?.name || expense.concept}
                        </p>
                        {expense.inventory && (
                          <p className="text-xs text-muted">SKU: {expense.inventory.sku}</p>
                        )}
                        {expense.notes && (
                          <p className="text-xs text-muted mt-0.5">{expense.notes}</p>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center font-medium text-foreground">
                      {expense.quantity}
                    </td>
                    <td className="px-6 py-4 text-right text-sm text-muted">
                      ${expense.unit_price.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <span className={`text-sm font-semibold ${
                        expense.type === 'sale'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}>
                        ${expense.total_amount.toLocaleString()}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {expense.tables ? (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-indigo-50 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-400">
                          {expense.tables.name}
                        </span>
                      ) : (
                        <span className="text-xs text-muted">Sin mesa</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => deleteExpense(expense.id)}
                        className="p-2 text-muted hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-all"
                        title="Eliminar"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

