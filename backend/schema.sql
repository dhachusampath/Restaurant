CREATE TABLE IF NOT EXISTS staff (
  id SERIAL PRIMARY KEY,
  username VARCHAR(100) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('ADMIN', 'MANAGER', 'WAITER', 'KITCHEN')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS menu_items (
  id SERIAL PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  price NUMERIC(10, 2) NOT NULL,
  category VARCHAR(80) NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  order_number INTEGER NOT NULL,
  table_number INTEGER NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
  items JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO menu_items (name, price, category) VALUES
  ('Cold Coffee', 120.00, 'beverages'),
  ('Lemon Ice Tea', 90.00, 'beverages'),
  ('Margherita Pizza', 349.00, 'pizzas'),
  ('Farmhouse Pizza', 429.00, 'pizzas')
ON CONFLICT DO NOTHING;