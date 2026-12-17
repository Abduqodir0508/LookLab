'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Loader2,
  LogOut,
  Package,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  adminCreateProduct,
  adminDeleteOrder,
  adminDeleteProduct,
  adminFetchOrders,
  adminLogin,
  adminUpdateOrderStatus,
  adminUpdateProduct,
  adminUploadImage,
  fetchProducts,
} from '../../lib/api';

const EMPTY_FORM = {
  name: '',
  category: 'Tops',
  price: '',
  color_name: 'Black',
  color_hex: '#1C1917',
  sizes: 'XS, S, M, L, XL, XXL',
  image_url: '',
  description: '',
  material_preset: 'cotton',
};

export default function AdminPage() {
  const [token, setToken] = useState('');
  const [checkingAuth, setCheckingAuth] = useState(true);

  // Login form
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  // Dashboard state
  const [activeTab, setActiveTab] = useState('products');
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loadingData, setLoadingData] = useState(false);
  const [bannerError, setBannerError] = useState('');

  // Product modal/form
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [savingProduct, setSavingProduct] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem('looklab-admin-token');
    if (saved) setToken(saved);
    setCheckingAuth(false);
  }, []);

  const loadDashboard = useCallback(async (authToken) => {
    if (!authToken) return;
    setLoadingData(true);
    setBannerError('');
    try {
      const [prods, ords] = await Promise.all([
        fetchProducts(),
        adminFetchOrders(authToken),
      ]);
      setProducts(prods);
      setOrders(ords);
    } catch (err) {
      setBannerError(err.message || 'Failed to load admin data');
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (token) {
      loadDashboard(token);
    }
  }, [token, loadDashboard]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError('');
    try {
      const res = await adminLogin(username, password);
      window.localStorage.setItem('looklab-admin-token', res.token);
      setToken(res.token);
    } catch (err) {
      setLoginError(err.message || 'Invalid credentials');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = () => {
    window.localStorage.removeItem('looklab-admin-token');
    setToken('');
    setProducts([]);
    setOrders([]);
  };

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
  };

  const openEditModal = (product) => {
    setEditingId(product.id);
    setForm({
      name: product.name || '',
      category: product.category || 'Tops',
      price: String(product.price ?? ''),
      color_name: product.color_name || 'Black',
      color_hex: product.color_hex || '#1C1917',
      sizes: Array.isArray(product.sizes)
        ? product.sizes.join(', ')
        : 'XS, S, M, L, XL, XXL',
      image_url: product.image_url || '',
      description: product.description || '',
      material_preset: product.material_preset || 'cotton',
    });
    setShowForm(true);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setBannerError('');
    try {
      const url = await adminUploadImage(token, file);
      setForm((prev) => ({ ...prev, image_url: url }));
    } catch (err) {
      setBannerError(err.message || 'Image upload failed');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setSavingProduct(true);
    setBannerError('');
    try {
      const payload = {
        ...form,
        price: Number(form.price),
        sizes: form.sizes
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      };
      if (editingId) {
        const updated = await adminUpdateProduct(token, editingId, payload);
        setProducts((prev) =>
          prev.map((p) => (p.id === editingId ? updated : p))
        );
      } else {
        const created = await adminCreateProduct(token, payload);
        setProducts((prev) => [created, ...prev]);
      }
      setShowForm(false);
    } catch (err) {
      setBannerError(err.message || 'Could not save product');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (id) => {
    if (!window.confirm('Delete this garment from the catalog?')) return;
    try {
      await adminDeleteProduct(token, id);
      setProducts((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      setBannerError(err.message || 'Could not delete product');
    }
  };

  const handleOrderStatus = async (id, status) => {
    try {
      const updated = await adminUpdateOrderStatus(token, id, status);
      setOrders((prev) => prev.map((o) => (o.id === id ? updated : o)));
    } catch (err) {
      setBannerError(err.message || 'Could not update order status');
    }
  };

  const handleDeleteOrder = async (id) => {
    if (!window.confirm('Delete this order record?')) return;
    try {
      await adminDeleteOrder(token, id);
      setOrders((prev) => prev.filter((o) => o.id !== id));
    } catch (err) {
      setBannerError(err.message || 'Could not delete order');
    }
  };

  if (checkingAuth) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-champagne" />
      </div>
    );
  }

  if (!token) {
    return (
      <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4">
        <form
          onSubmit={handleLogin}
          className="w-full rounded-3xl border border-warm-border bg-white p-8 shadow-sm dark:border-obsidian-border dark:bg-obsidian-card"
        >
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-beige dark:bg-obsidian-bg">
              <ShieldCheck className="h-5 w-5 text-champagne dark:text-champagne-dark" />
            </div>
            <div>
              <h1 className="font-serif text-2xl font-semibold">Admin Atelier</h1>
              <p className="text-xs text-charcoal/60 dark:text-cream/60">
                Sign in with your LookLab admin credentials
              </p>
            </div>
          </div>

          {loginError && (
            <div className="mb-4 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-900/40 dark:bg-red-950/40 dark:text-red-300">
              {loginError}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-charcoal/70 dark:text-cream/70">
                Username
              </label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin"
                className="w-full rounded-xl border border-warm-border bg-cream/50 px-3.5 py-2.5 text-sm outline-none focus:border-champagne dark:border-obsidian-border dark:bg-obsidian-bg"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-charcoal/70 dark:text-cream/70">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-warm-border bg-cream/50 px-3.5 py-2.5 text-sm outline-none focus:border-champagne dark:border-obsidian-border dark:bg-obsidian-bg"
              />
            </div>

            <button
              type="submit"
              disabled={loggingIn}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-charcoal py-3 text-sm font-semibold text-cream transition hover:bg-charcoal/90 disabled:opacity-60 dark:bg-champagne-dark dark:text-obsidian-bg"
            >
              {loggingIn ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                'Sign In'
              )}
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-champagne dark:text-champagne-dark">
            LookLab Management
          </p>
          <h1 className="font-serif text-3xl font-semibold">Admin Panel</h1>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => loadDashboard(token)}
            className="flex items-center gap-1.5 rounded-xl border border-warm-border bg-white px-3.5 py-2 text-xs font-semibold transition hover:border-champagne dark:border-obsidian-border dark:bg-obsidian-card"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-1.5 rounded-xl border border-warm-border bg-white px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:border-red-300 dark:border-obsidian-border dark:bg-obsidian-card dark:text-red-400"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>
        </div>
      </div>

      {bannerError && (
        <div className="mb-5 rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
          {bannerError}
        </div>
      )}

      {/* Tabs */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('products')}
            className={`flex items-center gap-2 rounded-full px-5 py-2 text-xs font-semibold transition ${
              activeTab === 'products'
                ? 'bg-charcoal text-cream dark:bg-champagne-dark dark:text-obsidian-bg'
                : 'border border-warm-border bg-white text-charcoal/70 dark:border-obsidian-border dark:bg-obsidian-card dark:text-cream/70'
            }`}
          >
            <ShoppingBag className="h-4 w-4" />
            Products ({products.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('orders')}
            className={`flex items-center gap-2 rounded-full px-5 py-2 text-xs font-semibold transition ${
              activeTab === 'orders'
                ? 'bg-charcoal text-cream dark:bg-champagne-dark dark:text-obsidian-bg'
                : 'border border-warm-border bg-white text-charcoal/70 dark:border-obsidian-border dark:bg-obsidian-card dark:text-cream/70'
            }`}
          >
            <Package className="h-4 w-4" />
            Orders ({orders.length})
          </button>
        </div>

        {activeTab === 'products' && (
          <button
            type="button"
            onClick={openCreateModal}
            className="flex items-center gap-1.5 rounded-xl bg-charcoal px-4 py-2.5 text-xs font-semibold text-cream transition hover:bg-charcoal/90 dark:bg-champagne-dark dark:text-obsidian-bg"
          >
            <Plus className="h-4 w-4" />
            Add Garment
          </button>
        )}
      </div>

      {/* PRODUCTS TAB */}
      {activeTab === 'products' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <div
              key={product.id}
              className="flex flex-col justify-between rounded-2xl border border-warm-border bg-white p-4 dark:border-obsidian-border dark:bg-obsidian-card"
            >
              <div className="flex gap-3.5">
                <div className="h-24 w-20 flex-shrink-0 overflow-hidden rounded-xl bg-beige dark:bg-obsidian-bg">
                  {product.image_url ? (
                    <img
                      src={product.image_url}
                      alt={product.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div
                      className="h-full w-full"
                      style={{ backgroundColor: product.color_hex || '#1C1917' }}
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-champagne dark:text-champagne-dark">
                    {product.category}
                  </span>
                  <h3 className="truncate text-sm font-semibold">{product.name}</h3>
                  <p className="mt-1 text-base font-bold">
                    ${Number(product.price).toFixed(2)}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-charcoal/60 dark:text-cream/60">
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-full border border-black/15"
                      style={{ backgroundColor: product.color_hex || '#1C1917' }}
                    />
                    {product.color_name} • {product.material_preset}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-end gap-2 border-t border-warm-border pt-3 dark:border-obsidian-border">
                <button
                  type="button"
                  onClick={() => openEditModal(product)}
                  className="flex items-center gap-1 rounded-lg border border-warm-border px-3 py-1.5 text-xs font-medium hover:border-champagne dark:border-obsidian-border"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteProduct(product.id)}
                  className="flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-900/40 dark:text-red-400 dark:hover:bg-red-950/30"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ORDERS TAB */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="rounded-2xl border border-warm-border bg-white p-12 text-center text-sm text-charcoal/60 dark:border-obsidian-border dark:bg-obsidian-card dark:text-cream/60">
              No confirmed orders yet. Orders confirmed via @loklab_bot will appear here.
            </div>
          ) : (
            orders.map((order) => (
              <div
                key={order.id}
                className="rounded-2xl border border-warm-border bg-white p-5 dark:border-obsidian-border dark:bg-obsidian-card"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-warm-border pb-4 dark:border-obsidian-border">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-base font-bold text-champagne dark:text-champagne-dark">
                        {order.order_code}
                      </span>
                      <span className="rounded-full bg-beige px-2.5 py-0.5 text-[11px] font-semibold uppercase dark:bg-obsidian-bg">
                        {order.status}
                      </span>
                      <span className="text-xs text-charcoal/60 dark:text-cream/60">
                        {order.language?.toUpperCase()}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-medium">
                      Telegram: {order.telegram_username || 'N/A'} (ID: {order.telegram_user_id})
                    </p>
                    <p className="mt-0.5 text-xs text-charcoal/70 dark:text-cream/70">
                      Address: {order.address} • Est: {order.delivery_estimate}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={order.status}
                      onChange={(e) => handleOrderStatus(order.id, e.target.value)}
                      className="rounded-xl border border-warm-border bg-cream px-3 py-1.5 text-xs font-semibold dark:border-obsidian-border dark:bg-obsidian-bg"
                    >
                      <option value="new">New</option>
                      <option value="contacted">Contacted</option>
                      <option value="completed">Completed</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => handleDeleteOrder(order.id)}
                      className="rounded-xl border border-red-200 p-2 text-red-600 hover:bg-red-50 dark:border-red-900/40 dark:text-red-400"
                      title="Delete order"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-3 space-y-1.5">
                  {(order.items || []).map((item, idx) => (
                    <div
                      key={`${order.id}-${idx}`}
                      className="flex items-center justify-between text-xs"
                    >
                      <span>
                        {item.name} — Size <strong>{item.size}</strong> × {item.quantity}
                      </span>
                      <span className="font-semibold">
                        ${Number(item.subtotal || item.price * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between border-t border-warm-border pt-2 text-sm font-bold dark:border-obsidian-border">
                    <span>Total</span>
                    <span>${Number(order.total_price).toFixed(2)}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ADD / EDIT PRODUCT MODAL */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-warm-border bg-white p-6 shadow-2xl dark:border-obsidian-border dark:bg-obsidian-card">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-serif text-2xl font-semibold">
                {editingId ? 'Edit Garment' : 'Add New Garment'}
              </h2>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-full p-1 hover:bg-beige dark:hover:bg-obsidian-bg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider">
                  Name
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-xl border border-warm-border bg-cream/50 px-3.5 py-2 text-sm dark:border-obsidian-border dark:bg-obsidian-bg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider">
                    Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full rounded-xl border border-warm-border bg-cream/50 px-3 py-2 text-sm dark:border-obsidian-border dark:bg-obsidian-bg"
                  >
                    <option value="Tops">Tops</option>
                    <option value="Outerwear">Outerwear</option>
                    <option value="Bottoms">Bottoms</option>
                    <option value="Shoes">Shoes</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider">
                    Price (USD)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="w-full rounded-xl border border-warm-border bg-cream/50 px-3.5 py-2 text-sm dark:border-obsidian-border dark:bg-obsidian-bg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider">
                    Color Name
                  </label>
                  <input
                    type="text"
                    value={form.color_name}
                    onChange={(e) =>
                      setForm({ ...form, color_name: e.target.value })
                    }
                    className="w-full rounded-xl border border-warm-border bg-cream/50 px-3 py-2 text-sm dark:border-obsidian-border dark:bg-obsidian-bg"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider">
                    Color Hex
                  </label>
                  <input
                    type="color"
                    value={form.color_hex}
                    onChange={(e) =>
                      setForm({ ...form, color_hex: e.target.value })
                    }
                    className="h-9 w-full cursor-pointer rounded-xl border border-warm-border bg-cream/50 p-1 dark:border-obsidian-border dark:bg-obsidian-bg"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider">
                    Material
                  </label>
                  <select
                    value={form.material_preset}
                    onChange={(e) =>
                      setForm({ ...form, material_preset: e.target.value })
                    }
                    className="w-full rounded-xl border border-warm-border bg-cream/50 px-3 py-2 text-sm dark:border-obsidian-border dark:bg-obsidian-bg"
                  >
                    <option value="cotton">Cotton</option>
                    <option value="suede">Suede</option>
                    <option value="wool">Wool</option>
                    <option value="leather">Leather</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider">
                  Sizes (comma-separated)
                </label>
                <input
                  type="text"
                  value={form.sizes}
                  onChange={(e) => setForm({ ...form, sizes: e.target.value })}
                  className="w-full rounded-xl border border-warm-border bg-cream/50 px-3.5 py-2 text-sm dark:border-obsidian-border dark:bg-obsidian-bg"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider">
                  Image URL or Upload to Supabase Storage
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={form.image_url}
                    onChange={(e) =>
                      setForm({ ...form, image_url: e.target.value })
                    }
                    placeholder="https://..."
                    className="flex-1 rounded-xl border border-warm-border bg-cream/50 px-3.5 py-2 text-sm dark:border-obsidian-border dark:bg-obsidian-bg"
                  />
                  <label className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-warm-border bg-beige px-3.5 py-2 text-xs font-semibold hover:border-champagne dark:border-obsidian-border dark:bg-obsidian-bg">
                    {uploadingImage ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Upload className="h-4 w-4" />
                    )}
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  className="w-full rounded-xl border border-warm-border bg-cream/50 px-3.5 py-2 text-sm dark:border-obsidian-border dark:bg-obsidian-bg"
                />
              </div>

              <button
                type="submit"
                disabled={savingProduct}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-charcoal py-3 text-sm font-semibold text-cream transition hover:bg-charcoal/90 disabled:opacity-60 dark:bg-champagne-dark dark:text-obsidian-bg"
              >
                {savingProduct ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                {editingId ? 'Save Changes' : 'Create Product'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
