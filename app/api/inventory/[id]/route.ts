import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

// PATCH - Actualizar un producto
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

    const updates: any = {}

    if (body.name !== undefined) {
      if (typeof body.name !== 'string' || body.name.trim() === '') {
        return NextResponse.json({ error: 'El nombre debe ser válido' }, { status: 400 })
      }
      updates.name = body.name.trim()
    }

    if (body.sku !== undefined) {
      if (typeof body.sku !== 'string' || body.sku.trim() === '') {
        return NextResponse.json({ error: 'El SKU debe ser válido' }, { status: 400 })
      }
      // Verificar si el SKU ya existe en otro producto
      const { data: existingSku } = await supabase
        .from('inventory')
        .select('id')
        .eq('sku', body.sku.trim())
        .eq('user_id', user.id)
        .neq('id', id)
        .single()

      if (existingSku) {
        return NextResponse.json({ error: 'Ya existe otro producto con este SKU' }, { status: 400 })
      }
      updates.sku = body.sku.trim()
    }

    if (body.description !== undefined) {
      updates.description = body.description?.trim() || null
    }

    if (body.category !== undefined) {
      updates.category = body.category?.trim() || 'Sin categoría'
    }

    if (body.quantity !== undefined) {
      if (typeof body.quantity !== 'number' || body.quantity < 0) {
        return NextResponse.json({ error: 'La cantidad debe ser un número válido' }, { status: 400 })
      }
      updates.quantity = body.quantity
    }

    if (body.min_stock !== undefined) {
      if (typeof body.min_stock !== 'number' || body.min_stock < 0) {
        return NextResponse.json({ error: 'El stock mínimo debe ser un número válido' }, { status: 400 })
      }
      updates.min_stock = body.min_stock
    }

    if (body.purchase_price !== undefined) {
      if (typeof body.purchase_price !== 'number' || body.purchase_price < 0) {
        return NextResponse.json({ error: 'El precio de compra debe ser un número válido' }, { status: 400 })
      }
      updates.purchase_price = body.purchase_price
    }

    if (body.sale_price !== undefined) {
      if (typeof body.sale_price !== 'number' || body.sale_price < 0) {
        return NextResponse.json({ error: 'El precio de venta debe ser un número válido' }, { status: 400 })
      }
      updates.sale_price = body.sale_price
    }

    if (body.supplier !== undefined) {
      updates.supplier = body.supplier?.trim() || null
    }

    if (body.location !== undefined) {
      updates.location = body.location?.trim() || null
    }

    if (body.status !== undefined) {
      if (!['active', 'inactive'].includes(body.status)) {
        return NextResponse.json({ error: 'Estado inválido' }, { status: 400 })
      }
      updates.status = body.status
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: 'No hay datos para actualizar' }, { status: 400 })
    }

    const { data: product, error } = await supabase
      .from('inventory')
      .update(updates)
      .eq('id', id)
      .eq('user_id', user.id)
      .select()
      .single()

    if (error) {
      console.error('Error updating product:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ product })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
  }
}

// DELETE - Eliminar un producto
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
      .from('inventory')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id)

    if (error) {
      console.error('Error deleting product:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
  }
}

