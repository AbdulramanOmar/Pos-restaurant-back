-- =============================================
-- نظام نقاط البيع للمطاعم - مخطط قاعدة البيانات
-- =============================================
-- التشغيل: psql -U postgres -d restaurant_pos -f sql/schema.sql

-- تفعيل إضافة pgcrypto لتشفير كلمات المرور
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- حذف الجداول الموجودة (لإعادة التهيئة)
DROP TABLE IF EXISTS order_items CASCADE;
DROP TABLE IF EXISTS orders CASCADE;
DROP TABLE IF EXISTS products CASCADE;
DROP TABLE IF EXISTS categories CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP SEQUENCE IF EXISTS order_number_seq;

-- =============================================
-- جدول المستخدمين
-- =============================================
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'cashier' CHECK (role IN ('admin', 'cashier')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);

-- =============================================
-- جدول التصنيفات
-- =============================================
CREATE TABLE categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) UNIQUE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================
-- جدول المنتجات
-- =============================================
CREATE TABLE products (
  id SERIAL PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  description TEXT,
  price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  image_url TEXT,
  category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  is_available BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_available ON products(is_available);
CREATE INDEX idx_products_name ON products(name);

-- =============================================
-- تسلسل أرقام الطلبات
-- =============================================
CREATE SEQUENCE order_number_seq START WITH 1000;

-- =============================================
-- جدول الطلبات
-- =============================================
CREATE TABLE orders (
  id SERIAL PRIMARY KEY,
  order_number INTEGER UNIQUE NOT NULL DEFAULT nextval('order_number_seq'),
  subtotal NUMERIC(10, 2) NOT NULL DEFAULT 0,
  discount NUMERIC(10, 2) NOT NULL DEFAULT 0,
  tax NUMERIC(10, 2) NOT NULL DEFAULT 0,
  total NUMERIC(10, 2) NOT NULL DEFAULT 0,
  payment_method VARCHAR(20) NOT NULL CHECK (payment_method IN ('cash', 'bankak')),
  payment_reference VARCHAR(50),
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'preparing', 'ready', 'completed', 'cancelled')),
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_created_at ON orders(created_at DESC);
CREATE INDEX idx_orders_created_by ON orders(created_by);
CREATE INDEX idx_orders_order_number ON orders(order_number);
CREATE INDEX idx_orders_payment_method ON orders(payment_method);

-- =============================================
-- جدول عناصر الطلبات
-- =============================================
CREATE TABLE order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
  product_name VARCHAR(200) NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
  subtotal NUMERIC(10, 2) NOT NULL CHECK (subtotal >= 0),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_order_items_order ON order_items(order_id);
CREATE INDEX idx_order_items_product ON order_items(product_id);

-- =============================================
-- دالة تحديث updated_at تلقائياً
-- =============================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE 'plpgsql';

-- تطبيق المُشغِّل على جميع الجداول
CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_categories_updated_at
  BEFORE UPDATE ON categories
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_products_updated_at
  BEFORE UPDATE ON products
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_orders_updated_at
  BEFORE UPDATE ON orders
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =============================================
-- البيانات الأولية
-- =============================================

-- مستخدم المدير (كلمة المرور: admin123)
INSERT INTO users (name, email, password_hash, role) VALUES
  ('مدير النظام', 'admin@restaurant.com', crypt('admin123', gen_salt('bf', 10)), 'admin');

-- مستخدم الكاشير (كلمة المرور: cashier123)
INSERT INTO users (name, email, password_hash, role) VALUES
  ('أحمد الكاشير', 'cashier@restaurant.com', crypt('cashier123', gen_salt('bf', 10)), 'cashier');

-- التصنيفات
INSERT INTO categories (name) VALUES
  ('برجر'),
  ('بيتزا'),
  ('دجاج'),
  ('مشروبات'),
  ('حلويات'),
  ('مقبلات');

-- المنتجات
INSERT INTO products (name, description, price, category_id, is_available, image_url) VALUES
  ('برجر دجاج', 'برجر دجاج مقرمش مع خس وطماطم وصوص خاص', 25.00, 1, true, 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=500&q=80'),
  ('برجر لحم', 'برجر لحم أنغوس طازج مع جبنة شيدر', 30.00, 1, true, 'https://images.unsplash.com/photo-1594212691516-74892e85a536?auto=format&fit=crop&w=500&q=80'),
  ('تشيز برجر', 'برجر لحم مع جبنة مزدوجة وبصل مكرمل', 35.00, 1, true, 'https://images.unsplash.com/photo-1586816001966-79b736744398?auto=format&fit=crop&w=500&q=80'),
  ('بيتزا بيبروني', 'بيتزا بيبروني كلاسيكية مع جبنة موزاريلا', 45.00, 2, true, 'https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=500&q=80'),
  ('بيتزا مارغريتا', 'بيتزا مارغريتا طازجة مع ريحان وطماطم', 40.00, 2, true, 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=500&q=80'),
  ('دجاج مقلي', 'قطع دجاج مقلية مقرمشة مع صوص حار', 28.00, 3, true, 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=500&q=80'),
  ('بطاطس مقلية', 'بطاطس مقلية ذهبية مقرمشة', 12.00, 6, true, 'https://images.unsplash.com/photo-1576107232684-1279f390859f?auto=format&fit=crop&w=500&q=80'),
  ('كولا', 'مشروب غازي كولا بارد', 5.00, 4, true, 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=500&q=80'),
  ('عصير برتقال', 'عصير برتقال طازج طبيعي', 10.00, 4, true, 'https://images.unsplash.com/photo-1613478223719-2ab802602423?auto=format&fit=crop&w=500&q=80'),
  ('كيكة شوكولاتة', 'كيكة شوكولاتة فاخرة مع صوص شوكولاتة', 20.00, 5, true, 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=500&q=80');


-- =============================================
-- انتهى إعداد قاعدة البيانات بنجاح
-- =============================================
