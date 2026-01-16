import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

// PATCH - Detener una sesión de tiempo
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient()
    
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const { id } = await params
    const endTime = new Date().toISOString()

    // Obtener la sesión con la información de la mesa
    const { data: session, error: fetchError } = await supabase
      .from('time_sessions')
      .select(`
        *,
        tables (
          id,
          name,
          hourly_rate
        )
      `)
      .eq('id', id)
      .eq('user_id', user.id)
      .single()

    if (fetchError || !session) {
      return NextResponse.json({ error: 'Sesión no encontrada' }, { status: 404 })
    }

    if (session.end_time) {
      return NextResponse.json({ error: 'Esta sesión ya ha sido finalizada' }, { status: 400 })
    }

    // Calcular duración y costo
    const startTime = new Date(session.start_time)
    const end = new Date(endTime)
    const durationMs = end.getTime() - startTime.getTime()
    const durationMinutes = Math.floor(durationMs / (1000 * 60))
    
    // Calcular horas a cobrar según la regla:
    // - Si tiene 30 minutos o menos, se cobra la hora completa
    // - Si tiene más de 30 minutos, se cobra la siguiente hora completa
    const hours = Math.floor(durationMinutes / 60)
    const remainingMinutes = durationMinutes % 60
    
    let hoursToCharge = hours
    if (remainingMinutes > 30) {
      hoursToCharge += 1 // Cobra la hora completa si pasa de 30 minutos
    } else if (remainingMinutes > 0) {
      hoursToCharge += 0.5 // Cobra media hora si está entre 1 y 30 minutos
    }
    
    // Si no ha pasado ni un minuto, cobra mínimo media hora
    if (hoursToCharge === 0) {
      hoursToCharge = 0.5
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const hourlyRate = (session.tables as any)?.hourly_rate || 0
    const totalCost = hoursToCharge * hourlyRate

    // Actualizar la sesión
    const { data: updatedSession, error: updateError } = await supabase
      .from('time_sessions')
      .update({
        end_time: endTime,
        duration_minutes: durationMinutes,
        total_cost: totalCost
      })
      .eq('id', id)
      .eq('user_id', user.id)
      .select(`
        *,
        tables (
          id,
          name,
          hourly_rate
        )
      `)
      .single()

    if (updateError) {
      console.error('Error updating session:', updateError)
      return NextResponse.json({ error: updateError.message }, { status: 500 })
    }

    // Registrar el ingreso en expenses (gastos y egresos)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const tableName = (updatedSession.tables as any)?.name || 'Mesa'
    const { error: expenseError } = await supabase
      .from('expenses')
      .insert({
        user_id: user.id,
        type: 'sale',
        concept: `Tiempo de mesa: ${tableName}`,
        product_id: null,
        quantity: 1, // Guardamos 1 sesión
        unit_price: totalCost, // El precio unitario es el total calculado
        total_amount: totalCost,
        table_id: updatedSession.table_id,
        notes: `Duración: ${durationMinutes} min (${hoursToCharge}h × $${hourlyRate.toLocaleString()}/h)`
      })

    if (expenseError) {
      console.error('Error creating expense record:', expenseError)
      // No retornamos error aquí porque la sesión ya se cerró correctamente
      // Solo logueamos el error
    }

    return NextResponse.json({ 
      session: updatedSession,
      calculation: {
        durationMinutes,
        hoursToCharge,
        hourlyRate,
        totalCost
      }
    })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
  }
}

// DELETE - Eliminar una sesión
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient()
    
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const { id } = await params

    const { error } = await supabase
      .from('time_sessions')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id)

    if (error) {
      console.error('Error deleting session:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
  }
}

