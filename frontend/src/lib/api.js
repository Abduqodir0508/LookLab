const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export const FALLBACK_PRODUCTS = [
  {
    id: 'demo-white-tee',
    name: 'Essential White T-Shirt',
    category: 'Tops',
    price: 29,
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
    id: 'demo-black-trousers',
    name: 'Tailored Black Trousers',
    category: 'Bottoms',
    price: 75,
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
    id: 'demo-suede-olimpiyka',
    name: 'Black Suede Zip Jacket (Olimpiyka)',
    category: 'Outerwear',
    price: 135,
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
    id: 'demo-suit-blazer',
    name: 'Champagne Wool Suit Blazer',
    category: 'Outerwear',
    price: 185,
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
    id: 'demo-suit-trousers',
    name: 'Charcoal Suit Trousers',
    category: 'Bottoms',
    price: 95,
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
    id: 'demo-white-sneakers',
    name: 'Minimalist White Sneakers',
    category: 'Shoes',
    price: 110,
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
    id: 'demo-suede-loafers',
    name: 'Espresso Suede Loafers',
    category: 'Shoes',
    price: 145,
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

export async function fetchProducts() {
  const res = await fetch(`${API_URL}/api/products`, { cache: 'no-store' });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to load products');
  return data.products || [];
}

export async function createCheckoutCode(items) {
  const res = await fetch(`${API_URL}/api/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Checkout failed');
  return data;
}

export async function adminLogin(username, password) {
  const res = await fetch(`${API_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Login failed');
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
  if (!res.ok) throw new Error(data.error || 'Create product failed');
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
  if (!res.ok) throw new Error(data.error || 'Update product failed');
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
  if (!res.ok) throw new Error(data.error || 'Delete product failed');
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
  if (!res.ok) throw new Error(data.error || 'Image upload failed');
  return data.url;
}

export async function adminFetchOrders(token) {
  const res = await fetch(`${API_URL}/api/orders`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to load orders');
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
  if (!res.ok) throw new Error(data.error || 'Failed to update order');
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
  if (!res.ok) throw new Error(data.error || 'Failed to delete order');
  return data;
}
