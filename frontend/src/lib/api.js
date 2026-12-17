const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export function formatUZS(value) {
  const num = Math.round(Number(value) || 0);
  return `${num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} so'm`;
}

export const CATEGORY_LABELS = {
  All: 'Barchasi',
  Tops: "Futbolka / Ko'ylak",
  Outerwear: 'Kurtka / Kostyum',
  Bottoms: 'Shimlar',
  Shoes: 'Poyabzal',
};

export const FALLBACK_PRODUCTS = [
  {
    id: 'demo-white-tee',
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
    id: 'demo-black-trousers',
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
    id: 'demo-suede-olimpiyka',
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
    id: 'demo-suit-blazer',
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
    id: 'demo-suit-trousers',
    name: 'Kulrang Kostyum Shimi',
    category: 'Bottoms',
    price: 780000,
    color_name: "To'q Kulrang",
    color_hex: '#3A3632',
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    image_url:
      'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=800&q=80',
    description:
      "Pidjaklar bilan mukammal uyg'unlashadigan klassik kostyum shimi.",
    material_preset: 'wool',
  },
  {
    id: 'demo-white-sneakers',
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
    id: 'demo-suede-loafers',
    name: 'Jigarrang Zamsha Lofer',
    category: 'Shoes',
    price: 1250000,
    color_name: 'Espresso Jigarrang',
    color_hex: '#4B3629',
    sizes: ['38', '39', '40', '41', '42', '43', '44', '45'],
    image_url:
      'https://images.unsplash.com/photo-1614252235316-8c857d38b5f4?auto=format&fit=crop&w=800&q=80',
    description:
      "Qo'lda ishlangan yumshoq zamsha loferlar, ichki qismi tabiiy charm.",
    material_preset: 'suede',
  },
];

export async function fetchProducts() {
  const res = await fetch(`${API_URL}/api/products`, { cache: 'no-store' });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Mahsulotlarni yuklab bo‘lmadi');
  return data.products || [];
}

export async function createCheckoutCode(items) {
  const res = await fetch(`${API_URL}/api/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Buyurtma kodini yaratib bo‘lmadi');
  return data;
}

export async function adminLogin(username, password) {
  const res = await fetch(`${API_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Login yoki parol noto‘g‘ri');
  return data;
}

export async function adminCreateProduct(token, payload) {
  const res = await fetch(`${API_URL}/api/products`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Mahsulot qo‘shib bo‘lmadi');
  return data.product;
}

export async function adminUpdateProduct(token, id, payload) {
  const res = await fetch(`${API_URL}/api/products/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Mahsulotni yangilab bo‘lmadi');
  return data.product;
}

export async function adminDeleteProduct(token, id) {
  const res = await fetch(`${API_URL}/api/products/${id}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Mahsulotni o‘chirib bo‘lmadi');
  return data;
}

export async function adminUploadImage(token, file) {
  const formData = new FormData();
  formData.append('image', file);
  const res = await fetch(`${API_URL}/api/upload`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Rasm yuklab bo‘lmadi');
  return data.url;
}

export async function adminFetchOrders(token) {
  const res = await fetch(`${API_URL}/api/orders`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Buyurtmalarni yuklab bo‘lmadi');
  return data.orders || [];
}

export async function adminUpdateOrderStatus(token, id, status) {
  const res = await fetch(`${API_URL}/api/orders/${id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ status }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Buyurtma holatini yangilab bo‘lmadi');
  return data.order;
}

export async function adminDeleteOrder(token, id) {
  const res = await fetch(`${API_URL}/api/orders/${id}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Buyurtmani o‘chirib bo‘lmadi');
  return data;
}
