require('dotenv').config();
const { supabase } = require('./config/supabase');

const STARTER_PRODUCTS = [
  {
    name: 'Essential White T-Shirt',
    category: 'Tops',
    price: 29.0,
    color_name: 'Optic White',
    color_hex: '#F5F5F0',
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    image_url:
      'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=80',
    description:
      'Heavyweight 240gsm combed organic cotton crewneck tee with a tailored studio drape.',
    material_preset: 'cotton',
  },
  {
    name: 'Tailored Black Trousers',
    category: 'Bottoms',
    price: 75.0,
    color_name: 'Obsidian Black',
    color_hex: '#1A1918',
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    image_url:
      'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=800&q=80',
    description:
      'Relaxed-tapered wool-blend trousers with clean front pleats and pressed crease.',
    material_preset: 'wool',
  },
  {
    name: 'Black Suede Zip Jacket (Olimpiyka)',
    category: 'Outerwear',
    price: 135.0,
    color_name: 'Matte Black',
    color_hex: '#22201E',
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    image_url:
      'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=800&q=80',
    description:
      'Minimalist luxury suede-touch zip-up olimpiyka jacket with stand collar and brushed metal zipper.',
    material_preset: 'suede',
  },
  {
    name: 'Champagne Wool Suit Blazer',
    category: 'Outerwear',
    price: 185.0,
    color_name: 'Warm Sand',
    color_hex: '#C8B8A2',
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    image_url:
      'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=800&q=80',
    description:
      'Single-breasted structured atelier blazer crafted from Italian virgin wool.',
    material_preset: 'wool',
  },
  {
    name: 'Charcoal Suit Trousers',
    category: 'Bottoms',
    price: 95.0,
    color_name: 'Warm Charcoal',
    color_hex: '#3A3632',
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    image_url:
      'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=800&q=80',
    description:
      'Classic tailored suit trousers designed to pair effortlessly with structured blazers.',
    material_preset: 'wool',
  },
  {
    name: 'Minimalist White Sneakers',
    category: 'Shoes',
    price: 110.0,
    color_name: 'Ivory White',
    color_hex: '#F2EFE9',
    sizes: ['38', '39', '40', '41', '42', '43', '44', '45'],
    image_url:
      'https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=800&q=80',
    description:
      'Full-grain calfskin low-top court sneakers with tonal stitched cupsole.',
    material_preset: 'leather',
  },
  {
    name: 'Espresso Suede Loafers',
    category: 'Shoes',
    price: 145.0,
    color_name: 'Espresso Brown',
    color_hex: '#4B3629',
    sizes: ['38', '39', '40', '41', '42', '43', '44', '45'],
    image_url:
      'https://images.unsplash.com/photo-1614252235316-8c857d38b5f4?auto=format&fit=crop&w=800&q=80',
    description:
      'Hand-lasted Italian suede penny loafers with supple leather lining.',
    material_preset: 'suede',
  },
];

async function runSeed() {
  if (!supabase) {
    console.error('Supabase is not configured. Check backend/.env');
    process.exit(1);
  }

  console.log('Checking existing products...');
  const { data: existing, error: fetchErr } = await supabase
    .from('products')
    .select('name');

  if (fetchErr) {
    console.error('Failed to query products:', fetchErr.message);
    process.exit(1);
  }

  const existingNames = new Set((existing || []).map((p) => p.name));
  const toInsert = STARTER_PRODUCTS.filter((p) => !existingNames.has(p.name));

  if (toInsert.length === 0) {
    console.log('All starter products already exist. Nothing to insert.');
    process.exit(0);
  }

  const { data: inserted, error: insertErr } = await supabase
    .from('products')
    .insert(toInsert)
    .select();

  if (insertErr) {
    console.error('Seed insert failed:', insertErr.message);
    process.exit(1);
  }

  console.log(`Seeded ${inserted.length} starter products successfully.`);
  process.exit(0);
}

runSeed();
