import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

// GET - Obtener todas las sesiones activas y recientes
export async function GET(request: Request) {
  try {
    const supabase = await createClient()
    
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status') // 'active' | 'completed' | 'all'

    let query = supabase
      .from('time_sessions')
      .select(`
        *,
        tables (
          id,
          name,
          hourly_rate
        )
      `)
      .eq('user_id', user.id)
      .order('start_time', { ascending: false })

    if (status === 'active') {
      query = query.is('end_time', null)
    } else if (status === 'completed') {
      query = query.not('end_time', 'is', null)
    }

    const { data: sessions, error } = await query

    if (error) {
      console.error('Error fetching sessions:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ sessions })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
  }
}

// POST - Iniciar una nueva sesión de tiempo
export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const body = await request.json()
    const { table_id } = body

    if (!table_id) {
      return NextResponse.json({ error: 'El ID de la mesa es requerido' }, { status: 400 })
    }

    // Verificar si la mesa ya tiene una sesión activa
    const { data: activeSessions } = await supabase
      .from('time_sessions')
      .select('id')
      .eq('table_id', table_id)
      .is('end_time', null)

    if (activeSessions && activeSessions.length > 0) {
      return NextResponse.json({ error: 'Esta mesa ya tiene una sesión activa' }, { status: 400 })
    }

    // Crear nueva sesión
    const { data: session, error } = await supabase
      .from('time_sessions')
      .insert({
        table_id,
        user_id: user.id,
        start_time: new Date().toISOString()
      })
      .select(`
        *,
        tables (
          id,
          name,
          hourly_rate
        )
      `)
      .single()

    if (error) {
      console.error('Error creating session:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ session }, { status: 201 })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
  }
}

