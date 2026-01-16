'use client'

import { useState, useEffect } from 'react'

interface Table {
  id: string
  name: string
}

interface Product {
  id: string
  name: string
  sku: string
  sale_price: number
  quantity: number
}

interface ExpenseFormProps {
  onClose: () => void
  onSuccess: () => void
}

export default function ExpenseForm({ onClose, onSuccess }: ExpenseFormProps) {
  const [formData, setFormData] = useState({
    type: 'sale' as 'expense' | 'sale',
    inputType: 'concept' as 'concept' | 'product',
    concept: '',
    product_id: '',
    quantity: 1,
    unit_price: 0,
    table_id: '',
    notes: ''
  })
  const [tables, setTables] = useState<Table[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchData()
  }, [])

  useEffect(() => {
    // Actualizar precio unitario cuando se selecciona un producto
    if (formData.product_id && formData.inputType === 'product') {
      const product = products.find(p => p.id === formData.product_id)
      if (product) {
        setFormData(prev => ({ ...prev, unit_price: product.sale_price }))
      }
    }
  }, [formData.product_id, formData.inputType, products])

  const fetchData = async () => {
    try {
      // Fetch active time sessions to get tables with active time
      const sessionsRes = await fetch('/api/time-sessions?status=active')
      const sessionsData = await sessionsRes.json()
      if (sessionsRes.ok) {
        // Extract tables from active sessions
        const activeTables = (sessionsData.sessions || []).map((session: any) => ({
          id: session.table_id,
          name: session.tables?.name || 'Mesa sin nombre'
        }))
        setTables(activeTables)
      }

      // Fetch products
      const productsRes = await fetch('/api/inventory')
      const productsData = await productsRes.json()
      if (productsRes.ok) {
        setProducts((productsData.products || []).filter((p: Product) => p.quantity > 0))
      }
    } catch (err) {
      console.error('Error fetching data:', err)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    try {
      const total_amount = formData.quantity * formData.unit_price

      const payload = {
        type: formData.type,
        concept: formData.inputType === 'concept' ? formData.concept : null,
        product_id: formData.inputType === 'product' ? formData.product_id : null,
        quantity: formData.quantity,
        unit_price: formData.unit_price,
        total_amount,
        table_id: formData.table_id || null,
        notes: formData.notes || null
      }

      const response = await fetch('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Error al guardar')
      }

      onSuccess()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido')
    } finally {
      setIsLoading(false)
    }
  }

  const getTotalAmount = () => {
    return formData.quantity * formData.unit_price
  }

  const getSelectedProduct = () => {
    return products.find(p => p.id === formData.product_id)
  }

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
      <div className="bg-card-bg border border-border rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden animate-slide-in">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border">
          <div>
            <h2 className="text-2xl font-bold text-foreground">Nuevo registro</h2>
            <p className="text-sm text-muted mt-1">Registra un gasto o venta</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-muted hover:text-foreground hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto max-h-[calc(90vh-180px)]">
          {/* Error message */}
          {error && (
            <div className="mb-6 p-4 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 text-sm">
              {error}
            </div>
          )}

          <div className="space-y-6">
            {/* Tipo */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Tipo de registro *
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, type: 'sale' }))}
                  className={`p-4 rounded-xl border-2 transition-all ${
                    formData.type === 'sale'
                      ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30'
                      : 'border-border hover:border-emerald-200 dark:hover:border-emerald-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                      formData.type === 'sale' 
                        ? 'bg-emerald-500' 
                        : 'bg-gray-100 dark:bg-slate-800'
                    }`}>
                      <svg className={`w-5 h-5 ${
                        formData.type === 'sale' ? 'text-white' : 'text-muted'
                      }`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                    </div>
                    <div className="text-left">
                      <p className={`font-medium ${
                        formData.type === 'sale' ? 'text-emerald-600 dark:text-emerald-400' : 'text-foreground'
                      }`}>Venta</p>
                      <p className="text-xs text-muted">Ingreso</p>
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, type: 'expense' }))}
                  className={`p-4 rounded-xl border-2 transition-all ${
                    formData.type === 'expense'
                      ? 'border-red-500 bg-red-50 dark:bg-red-950/30'
                      : 'border-border hover:border-red-200 dark:hover:border-red-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                      formData.type === 'expense' 
                        ? 'bg-red-500' 
                        : 'bg-gray-100 dark:bg-slate-800'
                    }`}>
                      <svg className={`w-5 h-5 ${
                        formData.type === 'expense' ? 'text-white' : 'text-muted'
                      }`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
                      </svg>
                    </div>
                    <div className="text-left">
                      <p className={`font-medium ${
                        formData.type === 'expense' ? 'text-red-600 dark:text-red-400' : 'text-foreground'
                      }`}>Gasto</p>
                      <p className="text-xs text-muted">Egreso</p>
                    </div>
                  </div>
                </button>
              </div>
            </div>

            {/* Tipo de entrada */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                ¿Qué deseas registrar? *
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, inputType: 'concept', product_id: '' }))}
                  className={`p-3 rounded-lg border transition-all ${
                    formData.inputType === 'concept'
                      ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400'
                      : 'border-border hover:border-indigo-200 dark:hover:border-indigo-800'
                  }`}
                >
                  Concepto libre
                </button>
                <button
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, inputType: 'product', concept: '' }))}
                  className={`p-3 rounded-lg border transition-all ${
                    formData.inputType === 'product'
                      ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400'
                      : 'border-border hover:border-indigo-200 dark:hover:border-indigo-800'
                  }`}
                >
                  Producto del inventario
                </button>
              </div>
            </div>

            {/* Concepto o Producto */}
            {formData.inputType === 'concept' ? (
              <div>
                <label htmlFor="concept" className="block text-sm font-medium text-foreground mb-2">
                  Concepto *
                </label>
                <input
                  type="text"
                  id="concept"
                  value={formData.concept}
                  onChange={(e) => setFormData(prev => ({ ...prev, concept: e.target.value }))}
                  required
                  className="w-full px-4 py-2.5 bg-background border border-border rounded-lg text-foreground placeholder-muted focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                  placeholder="Ej: Compra de hielo"
                />
              </div>
            ) : (
              <div>
                <label htmlFor="product_id" className="block text-sm font-medium text-foreground mb-2">
                  Producto *
                </label>
                <select
                  id="product_id"
                  value={formData.product_id}
                  onChange={(e) => setFormData(prev => ({ ...prev, product_id: e.target.value }))}
                  required
                  className="w-full px-4 py-2.5 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                >
                  <option value="">Selecciona un producto</option>
                  {products.map(product => (
                    <option key={product.id} value={product.id}>
                      {product.name} - ${product.sale_price.toLocaleString()} (Stock: {product.quantity})
                    </option>
                  ))}
                </select>
                {getSelectedProduct() && (
                  <p className="mt-2 text-sm text-muted">
                    Stock disponible: {getSelectedProduct()?.quantity} unidades
                  </p>
                )}
              </div>
            )}

            {/* Cantidad y Precio */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="quantity" className="block text-sm font-medium text-foreground mb-2">
                  Cantidad *
                </label>
                <input
                  type="number"
                  id="quantity"
                  value={formData.quantity}
                  onChange={(e) => setFormData(prev => ({ ...prev, quantity: parseInt(e.target.value) || 1 }))}
                  required
                  min="1"
                  max={getSelectedProduct()?.quantity}
                  className="w-full px-4 py-2.5 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                />
              </div>

              <div>
                <label htmlFor="unit_price" className="block text-sm font-medium text-foreground mb-2">
                  Precio unitario *
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <span className="text-muted">$</span>
                  </div>
                  <input
                    type="number"
                    id="unit_price"
                    value={formData.unit_price}
                    onChange={(e) => setFormData(prev => ({ ...prev, unit_price: parseFloat(e.target.value) || 0 }))}
                    required
                    min="0"
                    step="0.01"
                    className="w-full pl-8 pr-4 py-2.5 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                  />
                </div>
              </div>
            </div>

            {/* Total */}
            <div className="p-4 rounded-xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-indigo-600 dark:text-indigo-400">Total:</span>
                <span className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
                  ${getTotalAmount().toLocaleString()}
                </span>
              </div>
            </div>

            {/* Mesa */}
            <div>
              <label htmlFor="table_id" className="block text-sm font-medium text-foreground mb-2">
                Mesa activa (opcional)
              </label>
              <select
                id="table_id"
                value={formData.table_id}
                onChange={(e) => setFormData(prev => ({ ...prev, table_id: e.target.value }))}
                className="w-full px-4 py-2.5 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
              >
                <option value="">Sin mesa</option>
                {tables.length === 0 ? (
                  <option disabled>No hay mesas con tiempo activo</option>
                ) : (
                  tables.map(table => (
                    <option key={table.id} value={table.id}>{table.name}</option>
                  ))
                )}
              </select>
              {tables.length === 0 && (
                <p className="mt-2 text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                  No hay mesas con tiempo corriendo. Inicia el tiempo de una mesa primero.
                </p>
              )}
            </div>

            {/* Notas */}
            <div>
              <label htmlFor="notes" className="block text-sm font-medium text-foreground mb-2">
                Notas (opcional)
              </label>
              <textarea
                id="notes"
                value={formData.notes}
                onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                rows={3}
                className="w-full px-4 py-2.5 bg-background border border-border rounded-lg text-foreground placeholder-muted focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all resize-none"
                placeholder="Información adicional..."
              />
            </div>
          </div>
        </form>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-6 border-t border-border bg-gray-50 dark:bg-slate-800/50">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 bg-background border border-border text-foreground font-medium rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={handleSubmit}
            disabled={isLoading}
            className="px-5 py-2.5 bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white font-medium rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-indigo-500/30 hover:shadow-xl hover:shadow-indigo-500/40 flex items-center gap-2"
          >
            {isLoading ? (
              <>
                <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Guardando...
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                Guardar
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

