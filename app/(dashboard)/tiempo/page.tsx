import TimeTracker from './time-tracker'

export default function TiempoPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="space-y-1">
        <h1 className="text-3xl font-bold text-foreground tracking-tight">Registro de Tiempo</h1>
        <p className="text-muted">Controla el tiempo de uso de tus mesas</p>
      </div>

      {/* Content */}
      <TimeTracker />
    </div>
  )
}
