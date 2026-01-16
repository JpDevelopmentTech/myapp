import ExpensesManager from './expenses-manager'

export default function GastosPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="space-y-1">
        <h1 className="text-3xl font-bold text-foreground tracking-tight">Gastos y Egresos</h1>
        <p className="text-muted">Registra tus gastos y ventas</p>
      </div>

      {/* Content */}
      <ExpensesManager />
    </div>
  )
}
