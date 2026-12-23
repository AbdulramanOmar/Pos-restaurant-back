-- =============================================
-- Migration 002: Initial Data (Seed)
-- =============================================
-- This script provides the initial setup data for the POS.
-- The migration runner ensures this only runs once.

-- Admin user (Password: admin123)
INSERT INTO users (name, email, password_hash, role) 
VALUES ('مدير النظام', 'admin@restaurant.com', crypt('admin123', gen_salt('bf', 10)), 'admin')
ON CONFLICT (email) DO NOTHING;

-- Cashier user (Password: cashier123)
INSERT INTO users (name, email, password_hash, role) 
VALUES ('أحمد الكاشير', 'cashier@restaurant.com', crypt('cashier123', gen_salt('bf', 10)), 'cashier')
ON CONFLICT (email) DO NOTHING;

-- Categories
INSERT INTO categories (name) 
VALUES 
  ('برجر'),
  ('بيتزا'),
  ('دجاج'),
  ('مشروبات'),
  ('حلويات'),
  ('مقبلات')
ON CONFLICT (name) DO NOTHING;

-- Products
-- We use a DO block here to check if the products table is empty before inserting,
-- just to be extra safe in case someone manually runs the script.
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM products LIMIT 1) THEN
        INSERT INTO products (name, description, price, category_id, is_available, image_url) VALUES
          ('برجر دجاج', 'برجر دجاج مقرمش مع خس وطماطم وصوص خاص', 25.00, (SELECT id FROM categories WHERE name='برجر'), true, 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=500&q=80'),
          ('برجر لحم', 'برجر لحم أنغوس طازج مع جبنة شيدر', 30.00, (SELECT id FROM categories WHERE name='برجر'), true, 'https://images.unsplash.com/photo-1594212691516-74892e85a536?auto=format&fit=crop&w=500&q=80'),
          ('تشيز برجر', 'برجر لحم مع جبنة مزدوجة وبصل مكرمل', 35.00, (SELECT id FROM categories WHERE name='برجر'), true, 'https://images.unsplash.com/photo-1586816001966-79b736744398?auto=format&fit=crop&w=500&q=80'),
          ('بيتزا بيبروني', 'بيتزا بيبروني كلاسيكية مع جبنة موزاريلا', 45.00, (SELECT id FROM categories WHERE name='بيتزا'), true, 'https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=500&q=80'),
          ('بيتزا مارغريتا', 'بيتزا مارغريتا طازجة مع ريحان وطماطم', 40.00, (SELECT id FROM categories WHERE name='بيتزا'), true, 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=500&q=80'),
          ('دجاج مقلي', 'قطع دجاج مقلية مقرمشة مع صوص حار', 28.00, (SELECT id FROM categories WHERE name='دجاج'), true, 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=500&q=80'),
          ('بطاطس مقلية', 'بطاطس مقلية ذهبية مقرمشة', 12.00, (SELECT id FROM categories WHERE name='مقبلات'), true, 'https://images.unsplash.com/photo-1576107232684-1279f390859f?auto=format&fit=crop&w=500&q=80'),
          ('كولا', 'مشروب غازي كولا بارد', 5.00, (SELECT id FROM categories WHERE name='مشروبات'), true, 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=500&q=80'),
          ('عصير برتقال', 'عصير برتقال طازج طبيعي', 10.00, (SELECT id FROM categories WHERE name='مشروبات'), true, 'https://images.unsplash.com/photo-1613478223719-2ab802602423?auto=format&fit=crop&w=500&q=80'),
          ('كيكة شوكولاتة', 'كيكة شوكولاتة فاخرة مع صوص شوكولاتة', 20.00, (SELECT id FROM categories WHERE name='حلويات'), true, 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=500&q=80');
    END IF;
END $$;
