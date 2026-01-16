import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

// GET - Obtener todos los productos del inventario
export async function GET(request: Request) {
  try {
    const supabase = await createClient()
    
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const category = searchParams.get('category')
    const status = searchParams.get('status')
    const lowStock = searchParams.get('low_stock')

    let query = supabase
      .from('inventory')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (category) {
      query = query.eq('category', category)
    }

    if (status) {
      query = query.eq('status', status)
    }

    if (lowStock === 'true') {
      query = query.filter('quantity', 'lte', 'min_stock')
    }

    const { data: products, error } = await query

    if (error) {
      console.error('Error fetching inventory:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ products })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
  }
}

// POST - Crear un nuevo producto
export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const body = await request.json()
    const {
      name,
      sku,
      description,
      category,
      quantity,
      min_stock,
      purchase_price,
      sale_price,
      supplier,
      location,
      status
    } = body

    // Validaciones
    if (!name || typeof name !== 'string' || name.trim() === '') {
      return NextResponse.json({ error: 'El nombre es requerido' }, { status: 400 })
    }

    if (!sku || typeof sku !== 'string' || sku.trim() === '') {
      return NextResponse.json({ error: 'El SKU es requerido' }, { status: 400 })
    }

    if (quantity === undefined || quantity === null || typeof quantity !== 'number' || quantity < 0) {
      return NextResponse.json({ error: 'La cantidad debe ser un número válido' }, { status: 400 })
    }

    if (sale_price === undefined || sale_price === null || typeof sale_price !== 'number' || sale_price < 0) {
      return NextResponse.json({ error: 'El precio de venta debe ser un número válido' }, { status: 400 })
    }

    // Verificar si el SKU ya existe
    const { data: existingSku } = await supabase
      .from('inventory')
      .select('id')
      .eq('sku', sku.trim())
      .eq('user_id', user.id)
      .single()

    if (existingSku) {
      return NextResponse.json({ error: 'Ya existe un producto con este SKU' }, { status: 400 })
    }

    const { data: product, error } = await supabase
      .from('inventory')
      .insert({
        name: name.trim(),
        sku: sku.trim(),
        description: description?.trim() || null,
        category: category?.trim() || 'Sin categoría',
        quantity: quantity,
        min_stock: min_stock || 0,
        purchase_price: purchase_price || 0,
        sale_price: sale_price,
        supplier: supplier?.trim() || null,
        location: location?.trim() || null,
        status: status || 'active',
        user_id: user.id
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating product:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ product }, { status: 201 })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
  }
}

