import DashboardStats from './dashboard-stats'

export default async function DashboardPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="space-y-1">
        <h1 className="text-3xl font-bold text-foreground tracking-tight">Dashboard</h1>
        <p className="text-muted">Resumen de tu negocio</p>
      </div>

      {/* Stats */}
      <DashboardStats />
    </div>
  )
}
