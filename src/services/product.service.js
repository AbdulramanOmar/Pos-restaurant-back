const pool = require('../config/db');
const ApiError = require('../utils/ApiError');

class ProductService {
  async getAll({ search, category_id, is_available, page = 1, limit = 50 }) {
    const conditions = [];
    const params = [];
    let paramIndex = 1;

    if (search) {
      conditions.push(`(p.name ILIKE $${paramIndex} OR p.description ILIKE $${paramIndex})`);
      params.push(`%${search}%`);
      paramIndex++;
    }

    if (category_id) {
      conditions.push(`p.category_id = $${paramIndex}`);
      params.push(parseInt(category_id));
      paramIndex++;
    }

    if (is_available !== undefined && is_available !== '') {
      conditions.push(`p.is_available = $${paramIndex}`);
      params.push(is_available === 'true' || is_available === true);
      paramIndex++;
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // عدد العناصر الإجمالي
    const countQuery = `SELECT COUNT(*) FROM products p ${whereClause}`;
    const { rows: countRows } = await pool.query(countQuery, params);
    const total = parseInt(countRows[0].count);

    const pageNum = Math.max(1, parseInt(page) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit) || 50));
    const offset = (pageNum - 1) * limitNum;

    const dataQuery = `
      SELECT p.*, c.name as category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      ${whereClause}
      ORDER BY p.created_at DESC, p.id DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;
    params.push(limitNum, offset);

    const { rows } = await pool.query(dataQuery, params);

    return {
      products: rows,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    };
  }

  async getById(id) {
    const { rows } = await pool.query(
      `SELECT p.*, c.name as category_name
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE p.id = $1`,
      [id]
    );

    if (rows.length === 0) {
      throw new ApiError(404, 'المنتج غير موجود');
    }

    return rows[0];
  }

  async create(data) {
    const { name, description, price, image_url, category_id, is_available } = data;

    // التحقق من وجود التصنيف
    if (category_id) {
      const { rows: catRows } = await pool.query(
        'SELECT id FROM categories WHERE id = $1',
        [category_id]
      );
      if (catRows.length === 0) {
        throw new ApiError(400, 'التصنيف غير موجود');
      }
    }

    const { rows } = await pool.query(
      `INSERT INTO products (name, description, price, image_url, category_id, is_available)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [name, description || null, price, image_url || null, category_id || null, is_available !== false]
    );

    return await this.getById(rows[0].id);
  }

  async update(id, data) {
    // التحقق من وجود المنتج
    await this.getById(id);

    const fields = [];
    const params = [];
    let paramIndex = 1;

    if (data.name !== undefined) {
      fields.push(`name = $${paramIndex}`);
      params.push(data.name);
      paramIndex++;
    }
    if (data.description !== undefined) {
      fields.push(`description = $${paramIndex}`);
      params.push(data.description);
      paramIndex++;
    }
    if (data.price !== undefined) {
      fields.push(`price = $${paramIndex}`);
      params.push(data.price);
      paramIndex++;
    }
    if (data.image_url !== undefined) {
      fields.push(`image_url = $${paramIndex}`);
      params.push(data.image_url);
      paramIndex++;
    }
    if (data.category_id !== undefined) {
      if (data.category_id) {
        const { rows: catRows } = await pool.query(
          'SELECT id FROM categories WHERE id = $1',
          [data.category_id]
        );
        if (catRows.length === 0) {
          throw new ApiError(400, 'التصنيف غير موجود');
        }
      }
      fields.push(`category_id = $${paramIndex}`);
      params.push(data.category_id);
      paramIndex++;
    }
    if (data.is_available !== undefined) {
      fields.push(`is_available = $${paramIndex}`);
      params.push(data.is_available);
      paramIndex++;
    }

    if (fields.length === 0) {
      throw new ApiError(400, 'لا توجد بيانات للتحديث');
    }

    params.push(id);

    await pool.query(
      `UPDATE products SET ${fields.join(', ')} WHERE id = $${paramIndex}`,
      params
    );

    return await this.getById(id);
  }

  async delete(id) {
    await this.getById(id);

    // التحقق من عدم وجود طلبات مرتبطة
    const { rows: orderItems } = await pool.query(
      'SELECT id FROM order_items WHERE product_id = $1 LIMIT 1',
      [id]
    );

    if (orderItems.length > 0) {
      throw new ApiError(400, 'لا يمكن حذف المنتج لأنه مرتبط بطلبات سابقة. يمكنك تعطيله بدلاً من ذلك');
    }

    await pool.query('DELETE FROM products WHERE id = $1', [id]);
  }

  async toggleAvailability(id) {
    const product = await this.getById(id);

    await pool.query(
      'UPDATE products SET is_available = $1 WHERE id = $2',
      [!product.is_available, id]
    );

    return await this.getById(id);
  }
}

module.exports = new ProductService();
