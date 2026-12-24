'use client';

import { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import {
  Box,
  Camera,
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
import {
  CATEGORY_LABELS,
  FALLBACK_PRODUCTS,
  fetchProducts,
  formatUZS,
} from '../lib/api';
import {
  calculateRecommendedSize,
  CLOTHING_SIZES,
  SHOE_SIZES,
} from '../lib/sizing';
import CameraTryOn from './CameraTryOn';

const MannequinCanvas = dynamic(() => import('./MannequinCanvas'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center bg-beige/60 dark:bg-obsidian-card">
      <div className="flex items-center gap-2 text-sm text-charcoal/70 dark:text-cream/70">
        <Loader2 className="h-5 w-5 animate-spin text-champagne" />
        <span>3D Studiya yuklanmoqda...</span>
      </div>
    </div>
  ),
});

const CATEGORIES = ['All', 'Tops', 'Outerwear', 'Bottoms', 'Shoes'];

const CAMERA_PRESETS = [
  { key: 'front', label: 'Oldi' },
  { key: 'side', label: 'Yon' },
  { key: 'back', label: 'Orqa' },
];

export default function StudioClient() {
  const { theme } = useTheme();
  const { addItem, addLook } = useCart();

  // Studio mode: '3d' | 'camera'
  const [studioMode, setStudioMode] = useState('3d');

  // Mahsulotlar holati
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [usingFallback, setUsingFallback] = useState(false);

  // Filtr holati
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Maneken va o'lcham holati (faqat Erkak)
  const [heightCm, setHeightCm] = useState(175);
  const [weightKg, setWeightKg] = useState(70);
  const [heightInput, setHeightInput] = useState('175');
  const [weightInput, setWeightInput] = useState('70');
  const [manualSize, setManualSize] = useState(null);
  const [shoeSize, setShoeSize] = useState('42');

  // 3D boshqaruv holati
  const [isWalking, setIsWalking] = useState(false);
  const [cameraPreset, setCameraPreset] = useState('front');
  const [presetTrigger, setPresetTrigger] = useState(0);

  // Kiyintirilgan qatlamlar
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

  // Dastlabki obrazni avtomatik tanlash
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
    () => calculateRecommendedSize(heightCm, weightKg),
    [heightCm, weightKg]
  );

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

  const activeTryOnGarment = useMemo(
    () =>
      equipped.Outerwear ||
      equipped.Tops ||
      equipped.Bottoms ||
      products[0] ||
      null,
    [equipped, products]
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

  // Bo'y kiritish (bo'sh qolsa NaN bo'lmaydi, blur'da 140-220 ga moslanadi)
  const handleHeightInputChange = (val) => {
    setHeightInput(val);
    if (val === '') return;
    const parsed = Number(val);
    if (Number.isFinite(parsed) && parsed >= 140 && parsed <= 220) {
      setHeightCm(parsed);
    }
  };

  const handleHeightBlur = () => {
    const parsed = Number(heightInput);
    const clamped =
      heightInput.trim() !== '' && Number.isFinite(parsed)
        ? Math.max(140, Math.min(220, parsed))
        : 175;
    setHeightCm(clamped);
    setHeightInput(String(clamped));
  };

  // Vazn kiritish (bo'sh qolsa NaN bo'lmaydi, blur'da 35-180 ga moslanadi)
  const handleWeightInputChange = (val) => {
    setWeightInput(val);
    if (val === '') return;
    const parsed = Number(val);
    if (Number.isFinite(parsed) && parsed >= 35 && parsed <= 180) {
      setWeightKg(parsed);
    }
  };

  const handleWeightBlur = () => {
    const parsed = Number(weightInput);
    const clamped =
      weightInput.trim() !== '' && Number.isFinite(parsed)
        ? Math.max(35, Math.min(180, parsed))
        : 70;
    setWeightKg(clamped);
    setWeightInput(String(clamped));
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
      {usingFallback && (
        <div className="mb-5 flex items-center justify-between rounded-2xl border border-champagne/40 bg-beige/80 px-4 py-2.5 text-xs text-charcoal dark:border-champagne-dark/30 dark:bg-obsidian-card dark:text-cream/90">
          <span>
            Namuna kiyimlar ko‘rsatilmoqda. Jonli katalog va zakazlar uchun{' '}
            <code className="font-mono font-semibold">backend</code> serverini ishga tushiring.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* CHAP: 3D Kiyinish Xonasi / Kamera Try-On va Qomat Boshqaruvi */}
        <section className="lg:col-span-7">
          <div className="overflow-hidden rounded-3xl border border-warm-border bg-white shadow-sm dark:border-obsidian-border dark:bg-obsidian-card">
            {/* Yuqori Boshqaruv Paneli */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-warm-border px-4 py-3 dark:border-obsidian-border sm:px-5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStudioMode('3d')}
                  className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    studioMode === '3d'
                      ? 'bg-charcoal text-cream dark:bg-champagne-dark dark:text-obsidian-bg'
                      : 'border border-warm-border text-charcoal/70 hover:border-champagne dark:border-obsidian-border dark:text-cream/70'
                  }`}
                >
                  <Box className="h-3.5 w-3.5" />
                  3D Studiya
                </button>
                <button
                  type="button"
                  onClick={() => setStudioMode('camera')}
                  className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    studioMode === 'camera'
                      ? 'bg-charcoal text-cream dark:bg-champagne-dark dark:text-obsidian-bg'
                      : 'border border-warm-border text-charcoal/70 hover:border-champagne dark:border-obsidian-border dark:text-cream/70'
                  }`}
                >
                  <Camera className="h-3.5 w-3.5" />
                  Kamera Try-On
                </button>
                <span className="hidden items-center gap-1 rounded-full border border-warm-border px-3 py-1 text-[11px] font-medium text-charcoal/70 dark:border-obsidian-border dark:text-cream/70 sm:inline-flex">
                  <User className="h-3 w-3 text-champagne dark:text-champagne-dark" />
                  Erkak
                </span>
              </div>

              {studioMode === '3d' && (
                <div className="flex flex-wrap items-center gap-1">
                  {CAMERA_PRESETS.map((preset) => (
                    <button
                      key={preset.key}
                      type="button"
                      onClick={() => triggerCamera(preset.key)}
                      className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                        cameraPreset === preset.key
                          ? 'bg-beige text-charcoal dark:bg-obsidian-bg dark:text-champagne-dark'
                          : 'text-charcoal/60 hover:bg-beige/60 dark:text-cream/60 dark:hover:bg-obsidian-bg'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => triggerCamera('reset')}
                    className="flex items-center gap-1 rounded-full px-2.5 py-1 text-xs text-charcoal/60 transition hover:bg-beige/60 dark:text-cream/60 dark:hover:bg-obsidian-bg"
                    title="Kamerani tiklash"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Tiklash
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsWalking((w) => !w)}
                    className={`ml-1 flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                      isWalking
                        ? 'border-champagne bg-champagne text-charcoal dark:border-champagne-dark dark:bg-champagne-dark dark:text-obsidian-bg'
                        : 'border-warm-border text-charcoal hover:border-champagne dark:border-obsidian-border dark:text-cream'
                    }`}
                  >
                    <Footprints className="h-3.5 w-3.5" />
                    {isWalking ? 'Yurmoqda' : 'Yurish'}
                  </button>
                </div>
              )}
            </div>

            {/* 3D Sahna yoki Kamera Try-On */}
            <div className="relative h-[480px] sm:h-[540px]">
              {studioMode === '3d' ? (
                <>
                  <MannequinCanvas
                    heightCm={heightCm}
                    weightKg={weightKg}
                    isWalking={isWalking}
                    cameraPreset={cameraPreset}
                    presetTrigger={presetTrigger}
                    isDark={theme === 'dark'}
                  />

                  {/* Tavsiya etilgan razmer oynachasi (alohida va ustma-ust tushmaydi) */}
                  <div className="pointer-events-none absolute left-4 top-4 rounded-2xl border border-warm-border bg-cream/95 px-3.5 py-2.5 shadow-sm backdrop-blur-md dark:border-obsidian-border dark:bg-obsidian-bg/95">
                    <div className="flex items-center gap-2 text-xs">
                      <Sparkles className="h-3.5 w-3.5 flex-shrink-0 text-champagne dark:text-champagne-dark" />
                      <span className="text-charcoal/75 dark:text-cream/75">
                        Tavsiya etilgan:
                      </span>
                      <span className="rounded-md bg-charcoal px-2 py-0.5 text-[11px] font-bold text-cream dark:bg-champagne-dark dark:text-obsidian-bg">
                        {recommendation.size}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-charcoal/60 dark:text-cream/60">
                      {recommendation.fitNote} • BMI {recommendation.bmi}
                    </p>
                  </div>
                </>
              ) : (
                <CameraTryOn selectedGarment={activeTryOnGarment} />
              )}
            </div>

            {/* Bo'y va Vazn to'g'ridan-to'g'ri raqamda kiritish (slaydersiz) + Razmer tanlash */}
            <div className="space-y-4 border-t border-warm-border bg-cream/50 p-4 dark:border-obsidian-border dark:bg-obsidian-bg/40 sm:p-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {/* Bo'y (sm) */}
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-warm-border bg-white px-4 py-2.5 dark:border-obsidian-border dark:bg-obsidian-card">
                  <label
                    htmlFor="height-input"
                    className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-charcoal/80 dark:text-cream/80"
                  >
                    <Ruler className="h-4 w-4 text-champagne dark:text-champagne-dark" />
                    Bo&apos;y (sm)
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="height-input"
                      type="number"
                      min={140}
                      max={220}
                      value={heightInput}
                      onChange={(e) => handleHeightInputChange(e.target.value)}
                      onBlur={handleHeightBlur}
                      placeholder="175"
                      className="w-20 rounded-xl border border-warm-border bg-cream/60 px-2.5 py-1.5 text-right text-sm font-semibold outline-none transition focus:border-champagne dark:border-obsidian-border dark:bg-obsidian-bg dark:focus:border-champagne-dark"
                    />
                    <span className="text-xs font-medium text-charcoal/60 dark:text-cream/60">
                      sm
                    </span>
                  </div>
                </div>

                {/* Vazn (kg) */}
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-warm-border bg-white px-4 py-2.5 dark:border-obsidian-border dark:bg-obsidian-card">
                  <label
                    htmlFor="weight-input"
                    className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-charcoal/80 dark:text-cream/80"
                  >
                    <Weight className="h-4 w-4 text-champagne dark:text-champagne-dark" />
                    Vazn (kg)
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="weight-input"
                      type="number"
                      min={35}
                      max={180}
                      value={weightInput}
                      onChange={(e) => handleWeightInputChange(e.target.value)}
                      onBlur={handleWeightBlur}
                      placeholder="70"
                      className="w-20 rounded-xl border border-warm-border bg-cream/60 px-2.5 py-1.5 text-right text-sm font-semibold outline-none transition focus:border-champagne dark:border-obsidian-border dark:bg-obsidian-bg dark:focus:border-champagne-dark"
                    />
                    <span className="text-xs font-medium text-charcoal/60 dark:text-cream/60">
                      kg
                    </span>
                  </div>
                </div>
              </div>

              {/* Razmer tugmalari */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-charcoal/70 dark:text-cream/70">
                    Razmer:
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
                        className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                          isSelected
                            ? 'bg-charcoal text-cream dark:bg-champagne-dark dark:text-obsidian-bg'
                            : 'border border-warm-border bg-white text-charcoal/80 hover:border-champagne dark:border-obsidian-border dark:bg-obsidian-card dark:text-cream/80'
                        }`}
                      >
                        <span>{sz}</span>
                        {isRec && (
                          <span
                            title="Tavsiya etilgan"
                            className="text-[10px] text-champagne dark:text-champagne-dark"
                          >
                            ★
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-charcoal/70 dark:text-cream/70">
                    Oyoq kiyim:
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

          {/* Pastki ixcham Joriy Obraz qatori */}
          <div className="mt-4 rounded-3xl border border-warm-border bg-white p-4 shadow-sm dark:border-obsidian-border dark:bg-obsidian-card sm:px-5 sm:py-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-champagne dark:text-champagne-dark">
                    Joriy obraz
                  </p>
                  <p className="font-serif text-lg font-semibold leading-tight">
                    {equippedList.length} ta kiyim
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-[11px] text-charcoal/60 dark:text-cream/60">
                    Jami
                  </p>
                  <p className="font-serif text-xl font-semibold leading-tight">
                    {formatUZS(lookTotal)}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={equippedList.length === 0}
                  onClick={() => addLook(equipped, activeClothingSize, shoeSize)}
                  className="flex items-center gap-2 rounded-xl bg-charcoal px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-cream transition hover:bg-charcoal/90 disabled:opacity-40 dark:bg-champagne-dark dark:text-obsidian-bg dark:hover:bg-champagne"
                >
                  <ShoppingBag className="h-4 w-4" />
                  To‘liq obrazni savatga
                </button>
              </div>
            </div>

            {equippedList.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2 border-t border-warm-border pt-3 dark:border-obsidian-border">
                {['Tops', 'Outerwear', 'Bottoms', 'Shoes'].map((cat) => {
                  const item = equipped[cat];
                  if (!item) return null;
                  return (
                    <div
                      key={cat}
                      className="flex items-center gap-2 rounded-full border border-warm-border bg-cream/70 px-3 py-1 text-xs dark:border-obsidian-border dark:bg-obsidian-bg/70"
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full border border-black/15"
                        style={{ backgroundColor: item.color_hex || '#1C1917' }}
                      />
                      <span className="max-w-[140px] truncate font-medium">
                        {item.name}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setEquipped((prev) => ({ ...prev, [cat]: null }))
                        }
                        className="text-charcoal/40 hover:text-charcoal dark:text-cream/40 dark:hover:text-cream"
                        title="Olib tashlash"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* O'NG: Kiyimlar Katalogi */}
        <section className="lg:col-span-5">
          <div className="rounded-3xl border border-warm-border bg-white p-5 shadow-sm dark:border-obsidian-border dark:bg-obsidian-card">
            <div className="mb-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne dark:text-champagne-dark">
                Kiyimlar Katalogi
              </p>
              <h2 className="font-serif text-2xl font-semibold">
                Tanlangan Modellar
              </h2>
            </div>

            {/* Qidiruv */}
            <div className="relative mb-4">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal/40 dark:text-cream/40" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Kurtka, pidjak, shim qidirish..."
                className="w-full rounded-xl border border-warm-border bg-cream/60 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-champagne dark:border-obsidian-border dark:bg-obsidian-bg dark:focus:border-champagne-dark"
              />
            </div>

            {/* Kategoriya tugmalari */}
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
                  {CATEGORY_LABELS[cat] || cat}
                </button>
              ))}
            </div>

            {/* Mahsulotlar ro'yxati */}
            {loadingProducts ? (
              <div className="flex h-64 items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-champagne" />
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="py-12 text-center text-sm text-charcoal/60 dark:text-cream/60">
                Qidiruv bo‘yicha kiyim topilmadi.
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

                      <div className="flex min-w-0 flex-1 flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="truncate text-sm font-semibold">
                              {product.name}
                            </h3>
                            <span className="flex-shrink-0 text-sm font-bold text-charcoal dark:text-champagne-dark">
                              {formatUZS(product.price)}
                            </span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-charcoal/65 dark:text-cream/65">
                            <span>{CATEGORY_LABELS[product.category] || product.category}</span>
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
                            <span>•</span>
                            <span className="font-semibold text-charcoal/85 dark:text-cream/85">
                              Razmer: {targetSize}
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
                                Tanlangan
                              </>
                            ) : (
                              'Tanlash / Try-On'
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => addItem(product, targetSize)}
                            className="flex items-center justify-center gap-1.5 rounded-xl bg-charcoal px-3.5 py-2 text-xs font-semibold text-cream transition hover:bg-charcoal/90 dark:border dark:border-obsidian-border dark:bg-obsidian-card dark:text-cream dark:hover:border-champagne-dark"
                          >
                            <ShoppingBag className="h-3.5 w-3.5" />
                            <span>Savatga</span>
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
