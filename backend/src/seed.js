require('dotenv').config();
const { supabase } = require('./config/supabase');

const STARTER_PRODUCTS = [
  {
    name: 'Oq Klassik Futbolka',
    category: 'Tops',
    price: 290000,
    color_name: 'Oq',
    color_hex: '#F5F5F0',
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    image_url:
      'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=80',
    description:
      '240gr zichlikdagi 100% organik paxtadan tikilgan yumshoq va qulay klassik futbolka.',
    material_preset: 'cotton',
  },
  {
    name: 'Qora Klassik Shim',
    category: 'Bottoms',
    price: 650000,
    color_name: 'Qora',
    color_hex: '#1A1918',
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    image_url:
      'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=800&q=80',
    description:
      'Jun aralash matodan tikilgan, zamonaviy bichimdagi klassik qora shim.',
    material_preset: 'wool',
  },
  {
    name: 'Qora Zamsha Olimpiyka (Zip Kurtka)',
    category: 'Outerwear',
    price: 1150000,
    color_name: 'Mat Qora',
    color_hex: '#22201E',
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    image_url:
      'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=800&q=80',
    description:
      'Minimalist hashamatli zamsha zamokli olimpiyka kurtkasi, tik yoqa va metall zamok bilan.',
    material_preset: 'suede',
  },
  {
    name: 'Qaymoqrang Jun Kostyum Pidjak',
    category: 'Outerwear',
    price: 1650000,
    color_name: 'Qumrang',
    color_hex: '#C8B8A2',
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    image_url:
      'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=800&q=80',
    description:
      'Italiya junidan tikilgan bir tugmali tuzilmaviy atelye pidjagi.',
    material_preset: 'wool',
  },
  {
    name: 'Kulrang Kostyum Shimi',
    category: 'Bottoms',
    price: 780000,
    color_name: 'To‘q Kulrang',
    color_hex: '#3A3632',
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    image_url:
      'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=800&q=80',
    description:
      'Pidjaklar bilan mukammal uyg‘unlashadigan klassik kostyum shimi.',
    material_preset: 'wool',
  },
  {
    name: 'Oq Minimalist Krossovka',
    category: 'Shoes',
    price: 950000,
    color_name: 'Fil suyagi oq',
    color_hex: '#F2EFE9',
    sizes: ['38', '39', '40', '41', '42', '43', '44', '45'],
    image_url:
      'https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=800&q=80',
    description:
      'Tabiiy charmdan ishlangan, kundalik va klassik obrazlar uchun oq krossovka.',
    material_preset: 'leather',
  },
  {
    name: 'Jigarrang Zamsha Lofer',
    category: 'Shoes',
    price: 1250000,
    color_name: 'Espresso Jigarrang',
    color_hex: '#4B3629',
    sizes: ['38', '39', '40', '41', '42', '43', '44', '45'],
    image_url:
      'https://images.unsplash.com/photo-1614252235316-8c857d38b5f4?auto=format&fit=crop&w=800&q=80',
    description:
      'Qo‘lda ishlangan yumshoq zamsha loferlar, ichki qismi tabiiy charm.',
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
    .select('id, name, price');

  if (fetchErr) {
    console.error('Failed to query products:', fetchErr.message);
    process.exit(1);
  }

  const oldUsdNames = [
    'Essential White T-Shirt',
    'Tailored Black Trousers',
    'Black Suede Zip Jacket (Olimpiyka)',
    'Champagne Wool Suit Blazer',
    'Charcoal Suit Trousers',
    'Minimalist White Sneakers',
    'Espresso Suede Loafers',
  ];

  const toDeleteIds = (existing || [])
    .filter((p) => oldUsdNames.includes(p.name))
    .map((p) => p.id);

  if (toDeleteIds.length > 0) {
    await supabase.from('products').delete().in('id', toDeleteIds);
    console.log(`Replaced ${toDeleteIds.length} old USD starter items.`);
  }

  const remainingNames = new Set(
    (existing || [])
      .filter((p) => !oldUsdNames.includes(p.name))
      .map((p) => p.name)
  );
  const toInsert = STARTER_PRODUCTS.filter((p) => !remainingNames.has(p.name));

  if (toInsert.length === 0) {
    console.log('All Uzbek starter products already exist. Nothing to insert.');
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

  console.log(`Seeded ${inserted.length} Uzbek UZS starter products successfully.`);
  process.exit(0);
}

runSeed();
