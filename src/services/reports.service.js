const pool = require('../config/db');

class ReportsService {
  async getReports(period = 'today') {
    let dateFilter;
    let dateFilterAliased;
    let dateFormat;

    switch (period) {
      case 'week':
        dateFilter = `created_at >= CURRENT_DATE - INTERVAL '6 days'`;
        dateFilterAliased = `o.created_at >= CURRENT_DATE - INTERVAL '6 days'`;
        dateFormat = 'day';
        break;
      case 'month':
        dateFilter = `created_at >= CURRENT_DATE - INTERVAL '29 days'`;
        dateFilterAliased = `o.created_at >= CURRENT_DATE - INTERVAL '29 days'`;
        dateFormat = 'day';
        break;
      case 'today':
      default:
        dateFilter = `created_at >= CURRENT_DATE AND created_at < CURRENT_DATE + INTERVAL '1 day'`;
        dateFilterAliased = `o.created_at >= CURRENT_DATE AND o.created_at < CURRENT_DATE + INTERVAL '1 day'`;
        dateFormat = 'hour';
        break;
    }

    // إحصائيات عامة للفترة
    const summaryQuery = `
      SELECT 
        COALESCE(SUM(total), 0)::numeric as total_sales,
        COUNT(*)::int as total_orders,
        COALESCE(AVG(total), 0)::numeric as avg_order_value,
        COALESCE(MAX(total), 0)::numeric as max_order_value
      FROM orders
      WHERE ${dateFilter}
        AND status != 'cancelled'
    `;

    // أعلى ساعة مبيعات
    const peakHourQuery = `
      SELECT 
        EXTRACT(HOUR FROM created_at AT TIME ZONE 'UTC')::int as hour,
        COALESCE(SUM(total), 0)::numeric as sales
      FROM orders
      WHERE ${dateFilter}
        AND status != 'cancelled'
      GROUP BY EXTRACT(HOUR FROM created_at AT TIME ZONE 'UTC')
      ORDER BY sales DESC
      LIMIT 1
    `;

    // المبيعات حسب الفترة (timeline)
    let timelineQuery;
    if (dateFormat === 'hour') {
      timelineQuery = `
        SELECT 
          h.hour::int as label,
          COALESCE(SUM(o.total), 0)::numeric as sales,
          COALESCE(COUNT(o.id), 0)::int as orders_count
        FROM generate_series(0, 23) AS h(hour)
        LEFT JOIN orders o ON EXTRACT(HOUR FROM o.created_at AT TIME ZONE 'UTC') = h.hour
          AND o.created_at >= CURRENT_DATE AND o.created_at < CURRENT_DATE + INTERVAL '1 day'
          AND o.status != 'cancelled'
        GROUP BY h.hour
        ORDER BY h.hour ASC
      `;
    } else {
      const interval = period === 'week' ? '6 days' : '29 days';
      timelineQuery = `
        SELECT 
          d.date::date as label,
          COALESCE(SUM(o.total), 0)::numeric as sales,
          COALESCE(COUNT(o.id), 0)::int as orders_count
        FROM generate_series(
          CURRENT_DATE - INTERVAL '${interval}',
          CURRENT_DATE,
          '1 day'::interval
        ) AS d(date)
        LEFT JOIN orders o ON DATE(o.created_at AT TIME ZONE 'UTC') = d.date::date
          AND o.status != 'cancelled'
        GROUP BY d.date
        ORDER BY d.date ASC
      `;
    }

    // أعلى 10 منتجات مبيعاً
    const topProductsQuery = `
      SELECT 
        oi.product_name,
        SUM(oi.quantity)::int as total_quantity,
        SUM(oi.subtotal)::numeric as total_revenue
      FROM order_items oi
      JOIN orders o ON oi.order_id = o.id
      WHERE ${dateFilterAliased}
        AND o.status != 'cancelled'
      GROUP BY oi.product_name
      ORDER BY total_revenue DESC
      LIMIT 10
    `;

    // توزيع الطلبات حسب الحالة
    const statusDistributionQuery = `
      SELECT 
        status,
        COUNT(*)::int as count
      FROM orders
      WHERE ${dateFilter}
      GROUP BY status
    `;

    // المبيعات حسب التصنيف
    const categorySalesQuery = `
      SELECT 
        COALESCE(c.name, 'بدون تصنيف') as category_name,
        SUM(oi.subtotal)::numeric as total_revenue,
        SUM(oi.quantity)::int as total_quantity
      FROM order_items oi
      JOIN orders o ON oi.order_id = o.id
      LEFT JOIN products p ON oi.product_id = p.id
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE ${dateFilterAliased}
        AND o.status != 'cancelled'
      GROUP BY c.name
      ORDER BY total_revenue DESC
    `;

    // توزيع طرق الدفع
    const paymentMethodsQuery = `
      SELECT 
        payment_method,
        COALESCE(SUM(total), 0)::numeric as total_amount,
        COUNT(*)::int as orders_count
      FROM orders
      WHERE ${dateFilter}
        AND status != 'cancelled'
      GROUP BY payment_method
    `;

    const [
      summaryResult,
      peakHourResult,
      timelineResult,
      topProductsResult,
      statusDistributionResult,
      categorySalesResult,
      paymentMethodsResult,
    ] = await Promise.all([
      pool.query(summaryQuery),
      pool.query(peakHourQuery),
      pool.query(timelineQuery),
      pool.query(topProductsQuery),
      pool.query(statusDistributionQuery),
      pool.query(categorySalesQuery),
      pool.query(paymentMethodsQuery),
    ]);

    const summary = summaryResult.rows[0];
    const peakHour = peakHourResult.rows[0];

    return {
      summary: {
        total_sales: parseFloat(summary.total_sales),
        total_orders: summary.total_orders,
        avg_order_value: parseFloat(parseFloat(summary.avg_order_value).toFixed(2)),
        max_order_value: parseFloat(summary.max_order_value),
        peak_hour: peakHour ? { hour: peakHour.hour, sales: parseFloat(peakHour.sales) } : null,
      },
      timeline: timelineResult.rows.map((row) => ({
        label: row.label,
        sales: parseFloat(row.sales),
        orders_count: row.orders_count,
      })),
      top_products: topProductsResult.rows.map((row) => ({
        product_name: row.product_name,
        total_quantity: row.total_quantity,
        total_revenue: parseFloat(row.total_revenue),
      })),
      status_distribution: statusDistributionResult.rows.map((row) => ({
        status: row.status,
        count: row.count,
      })),
      category_sales: categorySalesResult.rows.map((row) => ({
        category_name: row.category_name,
        total_revenue: parseFloat(row.total_revenue),
        total_quantity: row.total_quantity,
      })),
      payment_methods: paymentMethodsResult.rows.map((row) => ({
        method: row.payment_method,
        total_amount: parseFloat(row.total_amount),
        orders_count: row.orders_count,
      })),
    };
  }
}

module.exports = new ReportsService();
