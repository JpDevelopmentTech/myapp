import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

// GET - Obtener todos los gastos/egresos
export async function GET(request: Request) {
  try {
    const supabase = await createClient()
    
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const startDate = searchParams.get('start_date')
    const endDate = searchParams.get('end_date')
    const tableId = searchParams.get('table_id')
    const type = searchParams.get('type') // 'expense' | 'sale'

    let query = supabase
      .from('expenses')
      .select(`
        *,
        tables (
          id,
          name
        ),
        inventory (
          id,
          name,
          sku
        )
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (startDate) {
      query = query.gte('created_at', startDate)
    }

    if (endDate) {
      query = query.lte('created_at', endDate)
    }

    if (tableId) {
      query = query.eq('table_id', tableId)
    }

    if (type) {
      query = query.eq('type', type)
    }

    const { data: expenses, error } = await query

    if (error) {
      console.error('Error fetching expenses:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ expenses })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
  }
}

// POST - Crear un nuevo gasto/egreso
export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const body = await request.json()
    const {
      type, // 'expense' | 'sale'
      concept,
      product_id,
      quantity,
      unit_price,
      total_amount,
      table_id,
      notes
    } = body

    // Validaciones
    if (!type || !['expense', 'sale'].includes(type)) {
      return NextResponse.json({ error: 'El tipo debe ser "expense" o "sale"' }, { status: 400 })
    }

    if (!concept && !product_id) {
      return NextResponse.json({ error: 'Debe proporcionar un concepto o seleccionar un producto' }, { status: 400 })
    }

    if (quantity === undefined || quantity === null || typeof quantity !== 'number' || quantity <= 0) {
      return NextResponse.json({ error: 'La cantidad debe ser un número válido mayor a 0' }, { status: 400 })
    }

    if (unit_price === undefined || unit_price === null || typeof unit_price !== 'number' || unit_price < 0) {
      return NextResponse.json({ error: 'El precio unitario debe ser un número válido' }, { status: 400 })
    }

    if (total_amount === undefined || total_amount === null || typeof total_amount !== 'number' || total_amount < 0) {
      return NextResponse.json({ error: 'El monto total debe ser un número válido' }, { status: 400 })
    }

    // Si es una venta con producto, actualizar inventario
    if (type === 'sale' && product_id) {
      const { data: product, error: productError } = await supabase
        .from('inventory')
        .select('quantity')
        .eq('id', product_id)
        .eq('user_id', user.id)
        .single()

      if (productError || !product) {
        return NextResponse.json({ error: 'Producto no encontrado' }, { status: 404 })
      }

      if (product.quantity < quantity) {
        return NextResponse.json({ 
          error: `Stock insuficiente. Disponible: ${product.quantity}` 
        }, { status: 400 })
      }

      // Descontar del inventario
      const { error: updateError } = await supabase
        .from('inventory')
        .update({ quantity: product.quantity - quantity })
        .eq('id', product_id)
        .eq('user_id', user.id)

      if (updateError) {
        console.error('Error updating inventory:', updateError)
        return NextResponse.json({ error: 'Error al actualizar inventario' }, { status: 500 })
      }
    }

    // Crear el gasto/egreso
    const { data: expense, error } = await supabase
      .from('expenses')
      .insert({
        user_id: user.id,
        type,
        concept: concept?.trim() || null,
        product_id: product_id || null,
        quantity,
        unit_price,
        total_amount,
        table_id: table_id || null,
        notes: notes?.trim() || null
      })
      .select(`
        *,
        tables (
          id,
          name
        ),
        inventory (
          id,
          name,
          sku
        )
      `)
      .single()

    if (error) {
      console.error('Error creating expense:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ expense }, { status: 201 })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
  }
}

