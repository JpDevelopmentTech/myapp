import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

// PATCH - Actualizar un gasto/egreso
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
    const body = await request.json()
    const { quantity, unit_price } = body

    console.log('PATCH /api/expenses/[id] - Request:', { id, quantity, unit_price, userId: user.id })

    // Validaciones
    if (quantity !== undefined && (typeof quantity !== 'number' || quantity <= 0)) {
      return NextResponse.json({ error: 'La cantidad debe ser un número mayor a 0' }, { status: 400 })
    }

    if (unit_price !== undefined && (typeof unit_price !== 'number' || unit_price < 0)) {
      return NextResponse.json({ error: 'El precio unitario debe ser un número válido' }, { status: 400 })
    }

    // Obtener el gasto actual
    const { data: expense, error: fetchError } = await supabase
      .from('expenses')
      .select('*')
      .eq('id', id)
      .eq('user_id', user.id)
      .single()

    if (fetchError || !expense) {
      console.error('Error fetching expense:', fetchError)
      console.log('Expense ID:', id)
      console.log('User ID:', user.id)
      return NextResponse.json({ error: 'Gasto no encontrado' }, { status: 404 })
    }

    const newQuantity = quantity !== undefined ? quantity : expense.quantity
    const newUnitPrice = unit_price !== undefined ? unit_price : expense.unit_price
    const newTotalAmount = newQuantity * newUnitPrice

    // Si es una venta con producto y cambió la cantidad, actualizar inventario
    if (expense.type === 'sale' && expense.product_id && quantity !== undefined) {
      const quantityDiff = newQuantity - expense.quantity

      const { data: product } = await supabase
        .from('inventory')
        .select('quantity')
        .eq('id', expense.product_id)
        .eq('user_id', user.id)
        .single()

      if (product) {
        const newInventoryQuantity = product.quantity - quantityDiff

        if (newInventoryQuantity < 0) {
          return NextResponse.json({ 
            error: `Stock insuficiente. Disponible: ${product.quantity}` 
          }, { status: 400 })
        }

        await supabase
          .from('inventory')
          .update({ quantity: newInventoryQuantity })
          .eq('id', expense.product_id)
          .eq('user_id', user.id)
      }
    }

    // Actualizar el gasto
    console.log('Updating expense in DB:', { 
      id, 
      userId: user.id,
      expenseUserId: expense.user_id,
      newQuantity, 
      newUnitPrice, 
      newTotalAmount 
    })
    
    const { data: updateResult, error: updateError } = await supabase
      .from('expenses')
      .update({
        quantity: newQuantity,
        unit_price: newUnitPrice,
        total_amount: newTotalAmount
      })
      .eq('id', id)
      .select()

    console.log('Update result:', { 
      updateResult, 
      error: updateError,
      rowsAffected: updateResult?.length 
    })

    if (updateError) {
      console.error('Error updating expense:', updateError)
      return NextResponse.json({ error: updateError.message }, { status: 500 })
    }

    if (!updateResult || updateResult.length === 0) {
      console.error('No rows were updated! This might be an RLS policy issue.')
      return NextResponse.json({ 
        error: 'No se pudo actualizar el registro. Verifica los permisos en Supabase.' 
      }, { status: 500 })
    }

    console.log('Expense updated successfully!')

    // El updateResult ya contiene el registro actualizado, pero sin las relaciones
    // Vamos a obtenerlo con las relaciones
    const { data: updatedExpense, error: fetchUpdatedError } = await supabase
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
      .eq('id', id)
      .single()

    if (fetchUpdatedError || !updatedExpense) {
      console.error('Error fetching updated expense:', fetchUpdatedError)
      // Si no podemos obtener el registro actualizado, devolvemos el resultado del update
      return NextResponse.json({ expense: updateResult[0] })
    }

    console.log('Returning updated expense:', updatedExpense)
    return NextResponse.json({ expense: updatedExpense })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
  }
}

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

