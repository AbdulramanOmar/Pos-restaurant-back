const pool = require('../config/db');
const ApiError = require('../utils/ApiError');

// تحولات الحالة المسموح بها
const ALLOWED_TRANSITIONS = {
  pending: ['completed', 'cancelled', 'preparing', 'ready'],
  preparing: ['completed', 'cancelled', 'ready'],
  ready: ['completed', 'cancelled'],
  completed: ['cancelled'],
  cancelled: [],
};

class OrderService {
  async getAll({ search, status, payment_method, date_from, date_to, page = 1, limit = 20 }) {
    const conditions = [];
    const params = [];
    let paramIndex = 1;

    if (search) {
      conditions.push(`o.order_number::text ILIKE $${paramIndex}`);
      params.push(`%${search}%`);
      paramIndex++;
    }

    if (status && status !== 'all') {
      conditions.push(`o.status = $${paramIndex}`);
      params.push(status);
      paramIndex++;
    }

    if (payment_method && payment_method !== 'all') {
      conditions.push(`o.payment_method = $${paramIndex}`);
      params.push(payment_method);
      paramIndex++;
    }

    if (date_from) {
      conditions.push(`o.created_at >= $${paramIndex}`);
      params.push(date_from);
      paramIndex++;
    }

    if (date_to) {
      conditions.push(`o.created_at <= $${paramIndex}`);
      params.push(date_to + 'T23:59:59.999Z');
      paramIndex++;
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // عدد العناصر الإجمالي
    const countQuery = `SELECT COUNT(*) FROM orders o ${whereClause}`;
    const { rows: countRows } = await pool.query(countQuery, params);
    const total = parseInt(countRows[0].count);

    const pageNum = Math.max(1, parseInt(page) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit) || 20));
    const offset = (pageNum - 1) * limitNum;

    const dataQuery = `
      SELECT o.*,
             u.name as created_by_name,
             (SELECT COUNT(*)::int FROM order_items oi WHERE oi.order_id = o.id) as items_count
      FROM orders o
      LEFT JOIN users u ON o.created_by = u.id
      ${whereClause}
      ORDER BY o.created_at DESC, o.id DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;
    params.push(limitNum, offset);

    const { rows } = await pool.query(dataQuery, params);

    return {
      orders: rows,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    };
  }

  async getById(id) {
    const { rows: orderRows } = await pool.query(
      `SELECT o.*, u.name as created_by_name
       FROM orders o
       LEFT JOIN users u ON o.created_by = u.id
       WHERE o.id = $1`,
      [id]
    );

    if (orderRows.length === 0) {
      throw new ApiError(404, 'الطلب غير موجود');
    }

    // جلب عناصر الطلب
    const { rows: itemRows } = await pool.query(
      `SELECT * FROM order_items WHERE order_id = $1 ORDER BY id ASC`,
      [id]
    );

    return {
      ...orderRows[0],
      items: itemRows,
    };
  }

  async create({ items, payment_method, payment_reference, discount = 0, tax = 0, created_by }) {
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      // 1. استخراج معرفات المنتجات
      const productIds = items.map((i) => i.product_id);

      // 2. جلب المنتجات والتحقق من وجودها
      const { rows: products } = await client.query(
        'SELECT id, name, price, is_available FROM products WHERE id = ANY($1)',
        [productIds]
      );

      // التحقق من وجود جميع المنتجات
      if (products.length !== new Set(productIds).size) {
        const foundIds = products.map((p) => p.id);
        const missingIds = productIds.filter((id) => !foundIds.includes(id));
        throw new ApiError(400, `المنتجات التالية غير موجودة: ${missingIds.join(', ')}`);
      }

      // 3. التحقق من توفر جميع المنتجات
      const unavailable = products.filter((p) => !p.is_available);
      if (unavailable.length > 0) {
        throw new ApiError(
          400,
          `المنتجات التالية غير متاحة حالياً: ${unavailable.map((p) => p.name).join('، ')}`
        );
      }

      // 4. حساب المجموع الفرعي مع الدقة العشرية
      let subtotal = 0;
      const orderItems = items.map((item) => {
        const product = products.find((p) => p.id === item.product_id);
        const unitPrice = Math.round(parseFloat(product.price) * 100) / 100;
        const itemSubtotal = Math.round(unitPrice * item.quantity * 100) / 100;
        subtotal = Math.round((subtotal + itemSubtotal) * 100) / 100;
        return {
          product_id: product.id,
          product_name: product.name,
          quantity: item.quantity,
          unit_price: unitPrice,
          subtotal: itemSubtotal,
        };
      });

      // 5. حساب الإجمالي بدقة منزلتين
      const numDiscount = Math.round(Number(discount || 0) * 100) / 100;
      const numTax = Math.round(Number(tax || 0) * 100) / 100;
      const total = Math.round((subtotal - numDiscount + numTax) * 100) / 100;

      if (total < 0) {
        throw new ApiError(400, 'الإجمالي لا يمكن أن يكون سالباً');
      }

      // 6. إنشاء الطلب
      const { rows: [order] } = await client.query(
        `INSERT INTO orders (order_number, subtotal, discount, tax, total, payment_method, payment_reference, status, created_by)
         VALUES (nextval('order_number_seq'), $1, $2, $3, $4, $5, $6, 'pending', $7)
         RETURNING *`,
        [subtotal, numDiscount, numTax, total, payment_method, payment_reference || null, created_by]
      );

      // 7. إنشاء عناصر الطلب
      for (const item of orderItems) {
        await client.query(
          `INSERT INTO order_items (order_id, product_id, product_name, quantity, unit_price, subtotal)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [order.id, item.product_id, item.product_name, item.quantity, item.unit_price, item.subtotal]
        );
      }

      // 8. تأكيد المعاملة
      await client.query('COMMIT');

      // 9. إرجاع الطلب الكامل
      return await this.getById(order.id);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async updateStatus(id, newStatus) {
    const order = await this.getById(id);
    const currentStatus = order.status;

    if (currentStatus === newStatus) {
      return order;
    }

    // التحقق من صحة التحول
    const allowedNextStatuses = ALLOWED_TRANSITIONS[currentStatus];

    if (!allowedNextStatuses || !allowedNextStatuses.includes(newStatus)) {
      const statusLabels = {
        pending: 'قيد الانتظار',
        preparing: 'قيد التحضير',
        ready: 'جاهز',
        completed: 'مكتمل',
        cancelled: 'ملغي',
      };

      throw new ApiError(
        400,
        `لا يمكن تغيير حالة الطلب من "${statusLabels[currentStatus]}" إلى "${statusLabels[newStatus]}"`
      );
    }

    await pool.query(
      'UPDATE orders SET status = $1 WHERE id = $2',
      [newStatus, id]
    );

    return await this.getById(id);
  }

  async deleteOrder(id) {
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      // التحقق من وجود الطلب
      const { rows } = await client.query('SELECT id, order_number FROM orders WHERE id = $1', [id]);

      if (rows.length === 0) {
        throw new ApiError(404, 'الطلب غير موجود');
      }

      const orderNumber = rows[0].order_number;

      // حذف عناصر الطلب أولاً
      await client.query('DELETE FROM order_items WHERE order_id = $1', [id]);

      // حذف الطلب
      await client.query('DELETE FROM orders WHERE id = $1', [id]);

      await client.query('COMMIT');

      return { order_number: orderNumber };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}

module.exports = new OrderService();
