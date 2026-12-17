'use client';

import { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import {
  Check,
  Footprints,
  Loader2,
  RotateCcw,
  Ruler,
  Search,
  ShoppingBag,
  Sparkles,
  User,
  Weight,
  X,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useCart } from '../context/CartContext';
import { FALLBACK_PRODUCTS, fetchProducts } from '../lib/api';
import {
  calculateRecommendedSize,
  CLOTHING_SIZES,
  SHOE_SIZES,
} from '../lib/sizing';

const MannequinCanvas = dynamic(() => import('./MannequinCanvas'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-[460px] items-center justify-center bg-beige/60 dark:bg-obsidian-card">
      <div className="flex items-center gap-2 text-sm text-charcoal/70 dark:text-cream/70">
        <Loader2 className="h-5 w-5 animate-spin text-champagne" />
        <span>Loading 3D Studio...</span>
      </div>
    </div>
  ),
});

const CATEGORIES = ['All', 'Tops', 'Outerwear', 'Bottoms', 'Shoes'];

export default function StudioClient() {
  const { theme } = useTheme();
  const { addItem, addLook } = useCart();

  // Products state
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [usingFallback, setUsingFallback] = useState(false);

  // Filter state
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Mannequin & Sizing state
  const [gender, setGender] = useState('male');
  const [heightCm, setHeightCm] = useState(178);
  const [weightKg, setWeightKg] = useState(74);
  const [calculatingSize, setCalculatingSize] = useState(false);
  const [manualSize, setManualSize] = useState(null);
  const [shoeSize, setShoeSize] = useState('42');

  // 3D Controls state
  const [isWalking, setIsWalking] = useState(false);
  const [cameraPreset, setCameraPreset] = useState('front');
  const [presetTrigger, setPresetTrigger] = useState(0);

  // Equipped layers
  const [equipped, setEquipped] = useState({
    Tops: null,
    Outerwear: null,
    Bottoms: null,
    Shoes: null,
  });

  useEffect(() => {
    let active = true;
    fetchProducts()
      .then((data) => {
        if (!active) return;
        if (data.length > 0) {
          setProducts(data);
          setUsingFallback(false);
        } else {
          setProducts(FALLBACK_PRODUCTS);
          setUsingFallback(true);
        }
      })
      .catch(() => {
        if (!active) return;
        setProducts(FALLBACK_PRODUCTS);
        setUsingFallback(true);
      })
      .finally(() => {
        if (active) setLoadingProducts(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Auto-equip starter look once products load
  useEffect(() => {
    if (products.length === 0) return;
    setEquipped((prev) => {
      if (prev.Tops || prev.Outerwear || prev.Bottoms || prev.Shoes) return prev;
      return {
        Tops: products.find((p) => p.category === 'Tops') || null,
        Outerwear: products.find((p) => p.category === 'Outerwear') || null,
        Bottoms: products.find((p) => p.category === 'Bottoms') || null,
        Shoes: products.find((p) => p.category === 'Shoes') || null,
      };
    });
  }, [products]);

  const recommendation = useMemo(
    () => calculateRecommendedSize(gender, heightCm, weightKg),
    [gender, heightCm, weightKg]
  );

  // Brief calculating shimmer when measurements change
  useEffect(() => {
    setCalculatingSize(true);
    const timer = setTimeout(() => {
      setCalculatingSize(false);
    }, 220);
    return () => clearTimeout(timer);
  }, [gender, heightCm, weightKg]);

  useEffect(() => {
    setShoeSize(recommendation.shoeSize);
  }, [recommendation.shoeSize]);

  const activeClothingSize = manualSize || recommendation.size;

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const catMatch = activeCategory === 'All' || p.category === activeCategory;
      const searchMatch =
        !searchQuery.trim() ||
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.description || '').toLowerCase().includes(searchQuery.toLowerCase());
      return catMatch && searchMatch;
    });
  }, [products, activeCategory, searchQuery]);

  const equippedList = useMemo(
    () => Object.values(equipped).filter(Boolean),
    [equipped]
  );

  const lookTotal = useMemo(
    () =>
      equippedList.reduce((sum, item) => sum + (Number(item.price) || 0), 0),
    [equippedList]
  );

  const toggleEquip = (product) => {
    setEquipped((prev) => {
      const current = prev[product.category];
      const isSame = current && current.id === product.id;
      return {
        ...prev,
        [product.category]: isSame ? null : product,
      };
    });
  };

  const triggerCamera = (preset) => {
    setCameraPreset(preset);
    setPresetTrigger((n) => n + 1);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
      {usingFallback && (
        <div className="mb-5 flex items-center justify-between rounded-2xl border border-champagne/40 bg-beige/80 px-4 py-2.5 text-xs text-charcoal dark:border-champagne-dark/30 dark:bg-obsidian-card dark:text-cream/90">
          <span>
            Showing curated studio preview items. Connect Supabase in{' '}
            <code className="font-mono font-semibold">backend/.env</code> to load live catalog &amp; checkout.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT: 3D Fitting Room & Body Controls */}
        <section className="lg:col-span-7">
          <div className="overflow-hidden rounded-3xl border border-warm-border bg-white shadow-sm dark:border-obsidian-border dark:bg-obsidian-card">
            {/* Top Bar Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-warm-border px-5 py-3.5 dark:border-obsidian-border">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setGender('male')}
                  className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    gender === 'male'
                      ? 'bg-charcoal text-cream dark:bg-champagne-dark dark:text-obsidian-bg'
                      : 'border border-warm-border text-charcoal/70 hover:border-champagne dark:border-obsidian-border dark:text-cream/70'
                  }`}
                >
                  <User className="h-3.5 w-3.5" />
                  Male
                </button>
                <button
                  type="button"
                  onClick={() => setGender('female')}
                  className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    gender === 'female'
                      ? 'bg-charcoal text-cream dark:bg-champagne-dark dark:text-obsidian-bg'
                      : 'border border-warm-border text-charcoal/70 hover:border-champagne dark:border-obsidian-border dark:text-cream/70'
                  }`}
                >
                  <User className="h-3.5 w-3.5" />
                  Female
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {['front', 'side', 'back'].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => triggerCamera(preset)}
                    className={`rounded-full px-3 py-1 text-xs font-medium capitalize transition ${
                      cameraPreset === preset
                        ? 'bg-beige text-charcoal dark:bg-obsidian-bg dark:text-champagne-dark'
                        : 'text-charcoal/60 hover:bg-beige/60 dark:text-cream/60 dark:hover:bg-obsidian-bg'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => triggerCamera('reset')}
                  className="flex items-center gap-1 rounded-full px-2.5 py-1 text-xs text-charcoal/60 transition hover:bg-beige/60 dark:text-cream/60 dark:hover:bg-obsidian-bg"
                  title="Reset Camera"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
                <button
                  type="button"
                  onClick={() => setIsWalking((w) => !w)}
                  className={`ml-1 flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                    isWalking
                      ? 'border-champagne bg-champagne text-charcoal dark:border-champagne-dark dark:bg-champagne-dark dark:text-obsidian-bg'
                      : 'border-warm-border text-charcoal hover:border-champagne dark:border-obsidian-border dark:text-cream'
                  }`}
                >
                  <Footprints className="h-3.5 w-3.5" />
                  {isWalking ? 'Walking (Yurish)' : 'Walk (Yurish)'}
                </button>
              </div>
            </div>

            {/* 3D Canvas */}
            <div className="relative h-[470px] sm:h-[540px]">
              <MannequinCanvas
                gender={gender}
                heightCm={heightCm}
                weightKg={weightKg}
                isWalking={isWalking}
                equipped={equipped}
                cameraPreset={cameraPreset}
                presetTrigger={presetTrigger}
                isDark={theme === 'dark'}
              />

              {/* Floating Smart Size Pill */}
              <div className="pointer-events-none absolute left-4 top-4 rounded-2xl border border-warm-border bg-cream/90 px-3.5 py-2 backdrop-blur-md dark:border-obsidian-border dark:bg-obsidian-bg/90">
                <div className="flex items-center gap-2 text-xs">
                  <Sparkles className="h-3.5 w-3.5 text-champagne dark:text-champagne-dark" />
                  <span className="text-charcoal/70 dark:text-cream/70">
                    Recommended:
                  </span>
                  {calculatingSize ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-champagne" />
                  ) : (
                    <span className="font-bold text-charcoal dark:text-cream">
                      {recommendation.size}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-[11px] text-charcoal/60 dark:text-cream/60">
                  {recommendation.fitNote} • BMI {recommendation.bmi}
                </p>
              </div>
            </div>

            {/* Body Morphing + Size Override Bar */}
            <div className="grid grid-cols-1 gap-5 border-t border-warm-border bg-cream/50 p-5 dark:border-obsidian-border dark:bg-obsidian-bg/40 sm:grid-cols-2">
              {/* Height */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-charcoal/75 dark:text-cream/75">
                    <Ruler className="h-3.5 w-3.5 text-champagne dark:text-champagne-dark" />
                    Height (cm)
                  </label>
                  <input
                    type="number"
                    min={145}
                    max={210}
                    value={heightCm}
                    onChange={(e) =>
                      setHeightCm(
                        Math.max(145, Math.min(210, Number(e.target.value) || 145))
                      )
                    }
                    className="w-16 rounded-lg border border-warm-border bg-white px-2 py-1 text-right text-xs font-semibold dark:border-obsidian-border dark:bg-obsidian-card"
                  />
                </div>
                <input
                  type="range"
                  min={145}
                  max={210}
                  value={heightCm}
                  onChange={(e) => setHeightCm(Number(e.target.value))}
                  className="looklab-slider w-full"
                />
              </div>

              {/* Weight */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-charcoal/75 dark:text-cream/75">
                    <Weight className="h-3.5 w-3.5 text-champagne dark:text-champagne-dark" />
                    Weight (kg)
                  </label>
                  <input
                    type="number"
                    min={40}
                    max={150}
                    value={weightKg}
                    onChange={(e) =>
                      setWeightKg(
                        Math.max(40, Math.min(150, Number(e.target.value) || 40))
                      )
                    }
                    className="w-16 rounded-lg border border-warm-border bg-white px-2 py-1 text-right text-xs font-semibold dark:border-obsidian-border dark:bg-obsidian-card"
                  />
                </div>
                <input
                  type="range"
                  min={40}
                  max={150}
                  value={weightKg}
                  onChange={(e) => setWeightKg(Number(e.target.value))}
                  className="looklab-slider w-full"
                />
              </div>

              {/* Size Override */}
              <div className="sm:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-charcoal/70 dark:text-cream/70">
                      Size:
                    </span>
                    {CLOTHING_SIZES.map((sz) => {
                      const isSelected = activeClothingSize === sz;
                      const isRec = recommendation.size === sz;
                      return (
                        <button
                          key={sz}
                          type="button"
                          onClick={() =>
                            setManualSize(sz === recommendation.size ? null : sz)
                          }
                          className={`relative rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                            isSelected
                              ? 'bg-charcoal text-cream dark:bg-champagne-dark dark:text-obsidian-bg'
                              : 'border border-warm-border bg-white text-charcoal/80 hover:border-champagne dark:border-obsidian-border dark:bg-obsidian-card dark:text-cream/80'
                          }`}
                        >
                          {sz}
                          {isRec && (
                            <span className="ml-1 text-[9px] text-champagne dark:text-champagne-dark">
                              ★
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-charcoal/70 dark:text-cream/70">
                      Shoe EU:
                    </span>
                    <select
                      value={shoeSize}
                      onChange={(e) => setShoeSize(e.target.value)}
                      className="rounded-lg border border-warm-border bg-white px-2.5 py-1 text-xs font-semibold dark:border-obsidian-border dark:bg-obsidian-card"
                    >
                      {SHOE_SIZES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Equipped Look Summary */}
          <div className="mt-5 rounded-3xl border border-warm-border bg-white p-5 shadow-sm dark:border-obsidian-border dark:bg-obsidian-card">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne dark:text-champagne-dark">
                  Current 3D Look
                </p>
                <h3 className="font-serif text-xl font-semibold">
                  {equippedList.length} {equippedList.length === 1 ? 'Piece' : 'Pieces'} Equipped
                </h3>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-xs text-charcoal/60 dark:text-cream/60">
                    Look Total
                  </p>
                  <p className="font-serif text-2xl font-semibold">
                    ${lookTotal.toFixed(2)}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={equippedList.length === 0}
                  onClick={() => addLook(equipped, activeClothingSize, shoeSize)}
                  className="flex items-center gap-2 rounded-xl bg-charcoal px-4 py-3 text-xs font-semibold uppercase tracking-wider text-cream transition hover:bg-charcoal/90 disabled:opacity-40 dark:bg-champagne-dark dark:text-obsidian-bg dark:hover:bg-champagne"
                >
                  <ShoppingBag className="h-4 w-4" />
                  Add Look to Cart
                </button>
              </div>
            </div>

            {equippedList.length > 0 && (
              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {['Tops', 'Outerwear', 'Bottoms', 'Shoes'].map((cat) => {
                  const item = equipped[cat];
                  if (!item) return null;
                  return (
                    <div
                      key={cat}
                      className="flex items-center justify-between rounded-xl border border-warm-border bg-cream/60 px-3.5 py-2.5 dark:border-obsidian-border dark:bg-obsidian-bg/60"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="h-3.5 w-3.5 flex-shrink-0 rounded-full border border-black/15"
                          style={{ backgroundColor: item.color_hex || '#1C1917' }}
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold">{item.name}</p>
                          <p className="text-[11px] text-charcoal/60 dark:text-cream/60">
                            {cat} • ${Number(item.price).toFixed(2)}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setEquipped((prev) => ({ ...prev, [cat]: null }))
                        }
                        className="ml-2 rounded-full p-1 text-charcoal/40 hover:bg-beige hover:text-charcoal dark:text-cream/40 dark:hover:bg-obsidian-card dark:hover:text-cream"
                        title={`Remove ${cat}`}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* RIGHT: Curated Garment Catalog */}
        <section className="lg:col-span-5">
          <div className="rounded-3xl border border-warm-border bg-white p-5 shadow-sm dark:border-obsidian-border dark:bg-obsidian-card">
            <div className="mb-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne dark:text-champagne-dark">
                Lookbook Catalog
              </p>
              <h2 className="font-serif text-2xl font-semibold">
                Curated Pieces
              </h2>
            </div>

            {/* Search */}
            <div className="relative mb-4">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal/40 dark:text-cream/40" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search jackets, blazers, trousers..."
                className="w-full rounded-xl border border-warm-border bg-cream/60 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-champagne dark:border-obsidian-border dark:bg-obsidian-bg dark:focus:border-champagne-dark"
              />
            </div>

            {/* Category Tabs */}
            <div className="mb-5 flex flex-wrap gap-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    activeCategory === cat
                      ? 'bg-charcoal text-cream dark:bg-champagne-dark dark:text-obsidian-bg'
                      : 'border border-warm-border text-charcoal/70 hover:border-champagne dark:border-obsidian-border dark:text-cream/70'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Product List */}
            {loadingProducts ? (
              <div className="flex h-64 items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-champagne" />
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="py-12 text-center text-sm text-charcoal/60 dark:text-cream/60">
                No garments match your filter.
              </div>
            ) : (
              <div className="grid max-h-[680px] grid-cols-1 gap-3.5 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-1">
                {filteredProducts.map((product) => {
                  const isEquipped =
                    equipped[product.category]?.id === product.id;
                  const targetSize =
                    product.category === 'Shoes' ? shoeSize : activeClothingSize;

                  return (
                    <motion.div
                      key={product.id}
                      layout
                      className={`flex gap-3.5 rounded-2xl border p-3 transition ${
                        isEquipped
                          ? 'border-champagne bg-beige/50 dark:border-champagne-dark dark:bg-obsidian-bg'
                          : 'border-warm-border bg-cream/30 hover:border-champagne/60 dark:border-obsidian-border dark:bg-obsidian-bg/40'
                      }`}
                    >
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

                      <div className="flex flex-1 flex-col justify-between min-w-0">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="truncate text-sm font-semibold">
                              {product.name}
                            </h3>
                            <span className="flex-shrink-0 text-sm font-bold text-charcoal dark:text-champagne-dark">
                              ${Number(product.price).toFixed(2)}
                            </span>
                          </div>
                          <div className="mt-1 flex items-center gap-2 text-[11px] text-charcoal/65 dark:text-cream/65">
                            <span>{product.category}</span>
                            <span>•</span>
                            <span className="flex items-center gap-1">
                              <span
                                className="inline-block h-2.5 w-2.5 rounded-full border border-black/15"
                                style={{
                                  backgroundColor: product.color_hex || '#1C1917',
                                }}
                              />
                              {product.color_name}
                            </span>
                          </div>
                        </div>

                        <div className="mt-2.5 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => toggleEquip(product)}
                            className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                              isEquipped
                                ? 'bg-champagne text-charcoal dark:bg-champagne-dark dark:text-obsidian-bg'
                                : 'border border-warm-border bg-white text-charcoal hover:border-champagne dark:border-obsidian-border dark:bg-obsidian-card dark:text-cream'
                            }`}
                          >
                            {isEquipped ? (
                              <>
                                <Check className="h-3.5 w-3.5" />
                                Equipped
                              </>
                            ) : (
                              'Try on 3D'
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => addItem(product, targetSize)}
                            className="flex items-center justify-center gap-1 rounded-xl bg-charcoal px-3 py-2 text-xs font-semibold text-cream transition hover:bg-charcoal/90 dark:bg-obsidian-card dark:text-cream dark:border dark:border-obsidian-border dark:hover:border-champagne-dark"
                            title={`Add size ${targetSize} to cart`}
                          >
                            <ShoppingBag className="h-3.5 w-3.5" />
                            <span>+{targetSize}</span>
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
