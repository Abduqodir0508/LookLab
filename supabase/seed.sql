-- ============================================================
-- LookLab Boshlang'ich Mahsulotlar (O'zbek so'mida)
-- ============================================================

INSERT INTO public.products (name, category, price, color_name, color_hex, sizes, image_url, description, material_preset)
VALUES
  (
    'Oq Klassik Futbolka',
    'Tops',
    290000,
    'Oq',
    '#F5F5F0',
    '["XS","S","M","L","XL","XXL"]'::jsonb,
    'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=80',
    '240gr zichlikdagi 100% organik paxtadan tikilgan yumshoq va qulay klassik futbolka.',
    'cotton'
  ),
  (
    'Qora Klassik Shim',
    'Bottoms',
    650000,
    'Qora',
    '#1A1918',
    '["XS","S","M","L","XL","XXL"]'::jsonb,
    'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=800&q=80',
    'Jun aralash matodan tikilgan, zamonaviy bichimdagi klassik qora shim.',
    'wool'
  ),
  (
    'Qora Zamsha Olimpiyka (Zip Kurtka)',
    'Outerwear',
    1150000,
    'Mat Qora',
    '#22201E',
    '["XS","S","M","L","XL","XXL"]'::jsonb,
    'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=800&q=80',
    'Minimalist hashamatli zamsha zamokli olimpiyka kurtkasi, tik yoqa va metall zamok bilan.',
    'suede'
  ),
  (
    'Qaymoqrang Jun Kostyum Pidjak',
    'Outerwear',
    1650000,
    'Qumrang',
    '#C8B8A2',
    '["XS","S","M","L","XL","XXL"]'::jsonb,
    'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=800&q=80',
    'Italiya junidan tikilgan bir tugmali tuzilmaviy atelye pidjagi.',
    'wool'
  ),
  (
    'Kulrang Kostyum Shimi',
    'Bottoms',
    780000,
    'To''q Kulrang',
    '#3A3632',
    '["XS","S","M","L","XL","XXL"]'::jsonb,
    'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=800&q=80',
    'Pidjaklar bilan mukammal uyg''unlashadigan klassik kostyum shimi.',
    'wool'
  ),
  (
    'Oq Minimalist Krossovka',
    'Shoes',
    950000,
    'Fil suyagi oq',
    '#F2EFE9',
    '["38","39","40","41","42","43","44","45"]'::jsonb,
    'https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=800&q=80',
    'Tabiiy charmdan ishlangan, kundalik va klassik obrazlar uchun oq krossovka.',
    'leather'
  ),
  (
    'Jigarrang Zamsha Lofer',
    'Shoes',
    1250000,
    'Espresso Jigarrang',
    '#4B3629',
    '["38","39","40","41","42","43","44","45"]'::jsonb,
    'https://images.unsplash.com/photo-1614252235316-8c857d38b5f4?auto=format&fit=crop&w=800&q=80',
    'Qo''lda ishlangan yumshoq zamsha loferlar, ichki qismi tabiiy charm.',
    'suede'
  )
ON CONFLICT DO NOTHING;
