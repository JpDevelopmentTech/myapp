import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

// DELETE - Eliminar un gasto/egreso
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

    // Obtener el gasto antes de eliminarlo
    const { data: expense, error: fetchError } = await supabase
      .from('expenses')
      .select('*')
      .eq('id', id)
      .eq('user_id', user.id)
      .single()

    if (fetchError || !expense) {
      return NextResponse.json({ error: 'Gasto no encontrado' }, { status: 404 })
    }

    // Si es una venta con producto, devolver al inventario
    if (expense.type === 'sale' && expense.product_id) {
      const { data: product } = await supabase
        .from('inventory')
        .select('quantity')
        .eq('id', expense.product_id)
        .single()

      if (product) {
        await supabase
          .from('inventory')
          .update({ quantity: product.quantity + expense.quantity })
          .eq('id', expense.product_id)
      }
    }

    // Eliminar el gasto
    const { error } = await supabase
      .from('expenses')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id)

    if (error) {
      console.error('Error deleting expense:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
  }
}

