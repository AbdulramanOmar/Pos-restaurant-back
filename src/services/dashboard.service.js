const pool = require('../config/db');

class DashboardService {
  async getStats() {
    try {
      // مبيعات اليوم بتوقيت السودان
      const todaySalesQuery = `
        SELECT COALESCE(SUM(total), 0)::numeric as total_sales
        FROM orders
        WHERE created_at >= (now() AT TIME ZONE 'Africa/Khartoum')::date AT TIME ZONE 'Africa/Khartoum'
          AND created_at < ((now() AT TIME ZONE 'Africa/Khartoum')::date + INTERVAL '1 day') AT TIME ZONE 'Africa/Khartoum'
          AND status != 'cancelled'
      `;

      // طلبات اليوم بتوقيت السودان
      const todayOrdersQuery = `
        SELECT COUNT(*)::int as total_orders
        FROM orders
        WHERE created_at >= (now() AT TIME ZONE 'Africa/Khartoum')::date AT TIME ZONE 'Africa/Khartoum'
          AND created_at < ((now() AT TIME ZONE 'Africa/Khartoum')::date + INTERVAL '1 day') AT TIME ZONE 'Africa/Khartoum'
      `;

      // الطلبات المعلقة (آخر 48 ساعة)
      const pendingOrdersQuery = `
        SELECT COUNT(*)::int as pending_orders
        FROM orders
        WHERE status IN ('pending', 'preparing')
          AND created_at >= now() - INTERVAL '48 hours'
      `;

      // الطلبات المكتملة اليوم بتوقيت السودان
      const completedOrdersQuery = `
        SELECT COUNT(*)::int as completed_orders
        FROM orders
        WHERE created_at >= (now() AT TIME ZONE 'Africa/Khartoum')::date AT TIME ZONE 'Africa/Khartoum'
          AND created_at < ((now() AT TIME ZONE 'Africa/Khartoum')::date + INTERVAL '1 day') AT TIME ZONE 'Africa/Khartoum'
          AND status = 'completed'
      `;

      // آخر الطلبات
      const recentOrdersQuery = `
        SELECT o.id, o.order_number, o.total, o.payment_method, o.status, o.created_at,
               u.name as created_by_name,
               (SELECT COUNT(*)::int FROM order_items oi WHERE oi.order_id = o.id) as items_count
        FROM orders o
        LEFT JOIN users u ON o.created_by = u.id
        ORDER BY o.created_at DESC
        LIMIT 10
      `;

      // المنتجات الأكثر مبيعاً
      const topProductsQuery = `
        SELECT oi.product_id, oi.product_name, SUM(oi.quantity)::int as total_quantity, SUM(oi.subtotal)::numeric as total_revenue
        FROM order_items oi
        JOIN orders o ON oi.order_id = o.id
        WHERE o.status != 'cancelled'
        GROUP BY oi.product_id, oi.product_name
        ORDER BY total_quantity DESC
        LIMIT 5
      `;

      const [
        todaySalesResult,
        todayOrdersResult,
        pendingOrdersResult,
        completedOrdersResult,
        recentOrdersResult,
        topProductsResult,
      ] = await Promise.all([
        pool.query(todaySalesQuery),
        pool.query(todayOrdersQuery),
        pool.query(pendingOrdersQuery),
        pool.query(completedOrdersQuery),
        pool.query(recentOrdersQuery),
        pool.query(topProductsQuery),
      ]);

      return {
        today_sales: parseFloat(todaySalesResult.rows[0].total_sales),
        today_orders: todayOrdersResult.rows[0].total_orders,
        pending_orders: pendingOrdersResult.rows[0].pending_orders,
        completed_orders: completedOrdersResult.rows[0].completed_orders,
        recent_orders: recentOrdersResult.rows,
        top_products: topProductsResult.rows,
      };
    } catch (error) {
      throw error;
    }
  }

  async getChartData() {
    try {
      // المبيعات اليومية لآخر 30 يوم (Line Chart) بتوقيت السودان
      const monthlySalesQuery = `
        SELECT 
          d.date::date as date,
          COALESCE(SUM(o.total), 0)::numeric as sales,
          COALESCE(COUNT(o.id), 0)::int as orders_count
        FROM generate_series(
          (now() AT TIME ZONE 'Africa/Khartoum')::date - INTERVAL '29 days',
          (now() AT TIME ZONE 'Africa/Khartoum')::date,
          '1 day'::interval
        ) AS d(date)
        LEFT JOIN orders o 
          ON o.created_at >= d.date AT TIME ZONE 'Africa/Khartoum'
          AND o.created_at < (d.date + INTERVAL '1 day') AT TIME ZONE 'Africa/Khartoum'
          AND o.status != 'cancelled'
        GROUP BY d.date
        ORDER BY d.date ASC
      `;

      // توزيع طرق الدفع (Pie Chart) لآخر 30 يوم
      const paymentMethodsQuery = `
        SELECT 
          payment_method,
          COALESCE(SUM(total), 0)::numeric as total_amount,
          COUNT(*)::int as orders_count
        FROM orders
        WHERE status != 'cancelled'
          AND created_at >= now() - INTERVAL '30 days'
        GROUP BY payment_method
      `;

      const [monthlySalesResult, paymentMethodsResult] = await Promise.all([
        pool.query(monthlySalesQuery),
        pool.query(paymentMethodsQuery),
      ]);

      return {
        monthly_sales: monthlySalesResult.rows.map((row) => ({
          date: row.date,
          sales: parseFloat(row.sales),
          orders_count: row.orders_count,
        })),
        payment_methods: paymentMethodsResult.rows.map((row) => ({
          method: row.payment_method,
          total_amount: parseFloat(row.total_amount),
          orders_count: row.orders_count,
        })),
      };
    } catch (error) {
      throw error;
    }
  }
}

module.exports = new DashboardService();
