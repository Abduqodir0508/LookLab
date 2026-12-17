-- ============================================================
-- LookLab Starter Seed Data (Optional SQL Seed)
-- You can also run: cd backend && npm run seed
-- ============================================================

INSERT INTO public.products (name, category, price, color_name, color_hex, sizes, image_url, description, material_preset)
VALUES
  (
    'Essential White T-Shirt',
    'Tops',
    29.00,
    'Optic White',
    '#F5F5F0',
    '["XS","S","M","L","XL","XXL"]'::jsonb,
    'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=80',
    'Heavyweight 240gsm combed organic cotton crewneck tee with a tailored studio drape.',
    'cotton'
  ),
  (
    'Tailored Black Trousers',
    'Bottoms',
    75.00,
    'Obsidian Black',
    '#1A1918',
    '["XS","S","M","L","XL","XXL"]'::jsonb,
    'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=800&q=80',
    'Relaxed-tapered wool-blend trousers with clean front pleats and pressed crease.',
    'wool'
  ),
  (
    'Black Suede Zip Jacket (Olimpiyka)',
    'Outerwear',
    135.00,
    'Matte Black',
    '#22201E',
    '["XS","S","M","L","XL","XXL"]'::jsonb,
    'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=800&q=80',
    'Minimalist luxury suede-touch zip-up olimpiyka jacket with stand collar and brushed metal zipper.',
    'suede'
  ),
  (
    'Champagne Wool Suit Blazer',
    'Outerwear',
    185.00,
    'Warm Sand',
    '#C8B8A2',
    '["XS","S","M","L","XL","XXL"]'::jsonb,
    'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=800&q=80',
    'Single-breasted structured atelier blazer crafted from Italian virgin wool.',
    'wool'
  ),
  (
    'Charcoal Suit Trousers',
    'Bottoms',
    95.00,
    'Warm Charcoal',
    '#3A3632',
    '["XS","S","M","L","XL","XXL"]'::jsonb,
    'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=800&q=80',
    'Classic tailored suit trousers designed to pair effortlessly with structured blazers.',
    'wool'
  ),
  (
    'Minimalist White Sneakers',
    'Shoes',
    110.00,
    'Ivory White',
    '#F2EFE9',
    '["38","39","40","41","42","43","44","45"]'::jsonb,
    'https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=800&q=80',
    'Full-grain calfskin low-top court sneakers with tonal stitched cupsole.',
    'leather'
  ),
  (
    'Espresso Suede Loafers',
    'Shoes',
    145.00,
    'Espresso Brown',
    '#4B3629',
    '["38","39","40","41","42","43","44","45"]'::jsonb,
    'https://images.unsplash.com/photo-1614252235316-8c857d38b5f4?auto=format&fit=crop&w=800&q=80',
    'Hand-lasted Italian suede penny loafers with supple leather lining.',
    'suede'
  )
ON CONFLICT DO NOTHING;
