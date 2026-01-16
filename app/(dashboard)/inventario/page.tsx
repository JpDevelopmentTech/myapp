import InventoryManager from './inventory-manager'

export default function InventarioPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="space-y-1">
        <h1 className="text-3xl font-bold text-foreground tracking-tight">Inventario</h1>
        <p className="text-muted">Gestiona tus productos y existencias</p>
      </div>

      {/* Content */}
      <InventoryManager />
    </div>
  )
}
