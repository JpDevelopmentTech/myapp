import TablesManager from './tables-manager'

export default function MesasPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="space-y-1">
        <h1 className="text-3xl font-bold text-foreground tracking-tight">Mesas</h1>
        <p className="text-muted">Gestiona tus mesas de trabajo</p>
      </div>

      {/* Content */}
      <div className="bg-card-bg border border-border rounded-2xl p-6 shadow-md">
        <TablesManager />
      </div>
    </div>
  )
}
