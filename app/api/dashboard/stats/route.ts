import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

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

    // Construir filtros de fecha
    const dateFilter: any = {}
    if (startDate) dateFilter.gte = startDate
    if (endDate) dateFilter.lte = endDate

    // 1. INGRESOS Y GASTOS
    let expensesQuery = supabase
      .from('expenses')
      .select('type, total_amount, created_at')
      .eq('user_id', user.id)

    if (startDate) expensesQuery = expensesQuery.gte('created_at', startDate)
    if (endDate) expensesQuery = expensesQuery.lte('created_at', endDate)

    const { data: expenses } = await expensesQuery

    const totalSales = expenses?.filter(e => e.type === 'sale').reduce((sum, e) => sum + e.total_amount, 0) || 0
    const totalExpenses = expenses?.filter(e => e.type === 'expense').reduce((sum, e) => sum + e.total_amount, 0) || 0
    const balance = totalSales - totalExpenses

    // 2. PRODUCTOS MÁS VENDIDOS
    let productsQuery = supabase
      .from('expenses')
      .select(`
        product_id,
        quantity,
        total_amount,
        inventory (
          name,
          sku
        )
      `)
      .eq('user_id', user.id)
      .eq('type', 'sale')
      .not('product_id', 'is', null)

    if (startDate) productsQuery = productsQuery.gte('created_at', startDate)
    if (endDate) productsQuery = productsQuery.lte('created_at', endDate)

    const { data: productSales } = await productsQuery

    // Agrupar productos vendidos
    const productStats = productSales?.reduce((acc: any, sale: any) => {
      const productId = sale.product_id
      if (!acc[productId]) {
        acc[productId] = {
          product_id: productId,
          name: sale.inventory?.name || 'Producto desconocido',
          sku: sale.inventory?.sku || '',
          quantity: 0,
          revenue: 0
        }
      }
      acc[productId].quantity += sale.quantity
      acc[productId].revenue += sale.total_amount
      return acc
    }, {})

    const topProducts = Object.values(productStats || {})
      .sort((a: any, b: any) => b.revenue - a.revenue)
      .slice(0, 5)

    // 3. MESAS MÁS RENTABLES
    let tablesQuery = supabase
      .from('time_sessions')
      .select(`
        table_id,
        total_cost,
        duration_minutes,
        tables (
          name
        )
      `)
      .eq('user_id', user.id)
      .not('end_time', 'is', null)

    if (startDate) tablesQuery = tablesQuery.gte('end_time', startDate)
    if (endDate) tablesQuery = tablesQuery.lte('end_time', endDate)

    const { data: sessions } = await tablesQuery

    // Agrupar por mesa
    const tableStats = sessions?.reduce((acc: any, session: any) => {
      const tableId = session.table_id
      if (!acc[tableId]) {
        acc[tableId] = {
          table_id: tableId,
          name: session.tables?.name || 'Mesa sin nombre',
          sessions: 0,
          total_revenue: 0,
          total_minutes: 0
        }
      }
      acc[tableId].sessions += 1
      acc[tableId].total_revenue += session.total_cost || 0
      acc[tableId].total_minutes += session.duration_minutes || 0
      return acc
    }, {})

    const topTables = Object.values(tableStats || {})
      .sort((a: any, b: any) => b.total_revenue - a.total_revenue)
      .slice(0, 5)

    // 4. INVENTARIO BAJO STOCK
    const { data: lowStockProducts } = await supabase
      .from('inventory')
      .select('name, sku, quantity, min_stock')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .filter('quantity', 'lte', 'min_stock')
      .order('quantity', { ascending: true })
      .limit(5)

    // 5. VENTAS POR DÍA (últimos 7 días o según rango)
    const salesByDay = expenses?.reduce((acc: any, expense: any) => {
      const date = new Date(expense.created_at).toISOString().split('T')[0]
      if (!acc[date]) {
        acc[date] = { date, sales: 0, expenses: 0 }
      }
      if (expense.type === 'sale') {
        acc[date].sales += expense.total_amount
      } else {
        acc[date].expenses += expense.total_amount
      }
      return acc
    }, {})

    const dailyStats = Object.values(salesByDay || {})
      .sort((a: any, b: any) => a.date.localeCompare(b.date))
      .slice(-7) // Últimos 7 días

    // 6. TOTAL DE MESAS Y PRODUCTOS
    const { count: totalTables } = await supabase
      .from('tables')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)

    const { count: totalProducts } = await supabase
      .from('inventory')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('status', 'active')

    // 7. SESIONES ACTIVAS
    const { count: activeSessions } = await supabase
      .from('time_sessions')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .is('end_time', null)

    // 8. TOTAL DE SESIONES EN EL PERÍODO
    let totalSessionsQuery = supabase
      .from('time_sessions')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .not('end_time', 'is', null)

    if (startDate) totalSessionsQuery = totalSessionsQuery.gte('end_time', startDate)
    if (endDate) totalSessionsQuery = totalSessionsQuery.lte('end_time', endDate)

    const { count: totalSessionsCompleted } = await totalSessionsQuery

    return NextResponse.json({
      summary: {
        totalSales,
        totalExpenses,
        balance,
        totalTables: totalTables || 0,
        totalProducts: totalProducts || 0,
        activeSessions: activeSessions || 0,
        totalSessionsCompleted: totalSessionsCompleted || 0
      },
      topProducts,
      topTables,
      lowStockProducts: lowStockProducts || [],
      dailyStats
    })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
  }
}

