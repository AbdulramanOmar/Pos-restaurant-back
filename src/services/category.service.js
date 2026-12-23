const pool = require('../config/db');
const ApiError = require('../utils/ApiError');

class CategoryService {
  async getAll() {
    const { rows } = await pool.query(
      `SELECT c.*, COUNT(p.id)::int as product_count
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id
       GROUP BY c.id
       ORDER BY c.name ASC`
    );
    return rows;
  }

  async getById(id) {
    const { rows } = await pool.query(
      `SELECT c.*, COUNT(p.id)::int as product_count
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id
       WHERE c.id = $1
       GROUP BY c.id`,
      [id]
    );

    if (rows.length === 0) {
      throw new ApiError(404, 'التصنيف غير موجود');
    }

    return rows[0];
  }

  async create(data) {
    const { name } = data;

    // التحقق من عدم وجود تصنيف بنفس الاسم
    const { rows: existing } = await pool.query(
      'SELECT id FROM categories WHERE name = $1',
      [name]
    );

    if (existing.length > 0) {
      throw new ApiError(400, 'يوجد تصنيف بنفس الاسم مسبقاً');
    }

    const { rows } = await pool.query(
      'INSERT INTO categories (name) VALUES ($1) RETURNING *',
      [name]
    );

    return rows[0];
  }

  async update(id, data) {
    await this.getById(id);

    const { name } = data;

    // التحقق من عدم وجود تصنيف آخر بنفس الاسم
    const { rows: existing } = await pool.query(
      'SELECT id FROM categories WHERE name = $1 AND id != $2',
      [name, id]
    );

    if (existing.length > 0) {
      throw new ApiError(400, 'يوجد تصنيف بنفس الاسم مسبقاً');
    }

    const { rows } = await pool.query(
      'UPDATE categories SET name = $1 WHERE id = $2 RETURNING *',
      [name, id]
    );

    return rows[0];
  }

  async delete(id) {
    const category = await this.getById(id);

    // التحقق من عدم وجود منتجات مرتبطة
    if (category.product_count > 0) {
      throw new ApiError(400, `لا يمكن حذف التصنيف لأنه يحتوي على ${category.product_count} منتج. قم بنقل المنتجات أولاً`);
    }

    await pool.query('DELETE FROM categories WHERE id = $1', [id]);
  }
}

module.exports = new CategoryService();
