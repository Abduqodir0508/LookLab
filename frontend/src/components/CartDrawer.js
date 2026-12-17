'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Copy,
  ExternalLink,
  Minus,
  Plus,
  Send,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { CATEGORY_LABELS, createCheckoutCode, formatUZS } from '../lib/api';

const BOT_URL = process.env.NEXT_PUBLIC_BOT_URL || 'https://t.me/loklab_bot';

export default function CartDrawer() {
  const {
    items,
    isOpen,
    setIsOpen,
    updateQuantity,
    removeItem,
    clearCart,
    totalPrice,
  } = useCart();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [checkoutResult, setCheckoutResult] = useState(null);
  const [copied, setCopied] = useState(false);

  const handleCheckout = async () => {
    if (items.length === 0) return;
    setLoading(true);
    setError('');
    try {
      const payload = items.map((item) => ({
        id: item.id,
        name: item.name,
        category: item.category,
        size: item.size,
        quantity: item.quantity,
        price: item.price,
        color_name: item.color_name,
        color_hex: item.color_hex,
        image_url: item.image_url,
      }));
      const res = await createCheckoutCode(payload);
      setCheckoutResult(res);
      clearCart();
    } catch (err) {
      setError(err.message || 'Buyurtma kodini yaratib bo‘lmadi');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!checkoutResult?.code) return;
    try {
      await navigator.clipboard.writeText(checkoutResult.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard ruxsati bo'lmasa e'tiborsiz qoldirish
    }
  };

  const handleClose = () => {
    setIsOpen(false);
    setError('');
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col border-l border-warm-border bg-cream shadow-2xl dark:border-obsidian-border dark:bg-obsidian-bg"
          >
            <div className="flex items-center justify-between border-b border-warm-border px-6 py-4 dark:border-obsidian-border">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-5 w-5 text-champagne dark:text-champagne-dark" />
                <h2 className="font-serif text-xl font-semibold">Savatingiz</h2>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Savatni yopish"
                className="rounded-full p-1.5 text-charcoal/70 transition hover:bg-beige dark:text-cream/70 dark:hover:bg-obsidian-card"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {checkoutResult ? (
                <div className="rounded-2xl border border-champagne/50 bg-white p-6 text-center shadow-sm dark:border-champagne-dark/40 dark:bg-obsidian-card">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-champagne/20 text-champagne dark:text-champagne-dark">
                    <Send className="h-5 w-5" />
                  </div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-champagne dark:text-champagne-dark">
                    Buyurtma Kodi Tayyor
                  </p>
                  <div className="mt-3 flex items-center justify-center gap-2">
                    <span className="rounded-xl border border-warm-border bg-cream px-5 py-3 font-mono text-2xl font-bold tracking-wider text-charcoal dark:border-obsidian-border dark:bg-obsidian-bg dark:text-cream">
                      {checkoutResult.code}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="flex h-12 w-12 items-center justify-center rounded-xl border border-warm-border bg-beige text-charcoal transition hover:border-champagne dark:border-obsidian-border dark:bg-obsidian-bg dark:text-cream"
                      title="Kodni nusxalash"
                    >
                      {copied ? (
                        <Check className="h-5 w-5 text-emerald-600" />
                      ) : (
                        <Copy className="h-5 w-5" />
                      )}
                    </button>
                  </div>

                  <p className="mt-4 text-sm leading-relaxed text-charcoal/80 dark:text-cream/80">
                    Zakazni yakunlash uchun ushbu kodni{' '}
                    <a
                      href={BOT_URL}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-champagne underline dark:text-champagne-dark"
                    >
                      t.me/loklab_bot
                    </a>{' '}
                    botiga yuboring.
                  </p>

                  <div className="mt-4 rounded-xl bg-beige/70 p-3 text-left text-xs text-charcoal/80 dark:bg-obsidian-bg dark:text-cream/80">
                    <div className="flex justify-between font-semibold">
                      <span>Jami summa</span>
                      <span>{formatUZS(checkoutResult.total_price)}</span>
                    </div>
                  </div>

                  <a
                    href={BOT_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-charcoal px-5 py-3.5 text-sm font-semibold text-cream transition hover:bg-charcoal/90 dark:bg-champagne-dark dark:text-obsidian-bg dark:hover:bg-champagne"
                  >
                    <span>t.me/loklab_bot botini ochish</span>
                    <ExternalLink className="h-4 w-4" />
                  </a>

                  <button
                    type="button"
                    onClick={() => setCheckoutResult(null)}
                    className="mt-3 text-xs font-medium text-charcoal/60 underline hover:text-charcoal dark:text-cream/60 dark:hover:text-cream"
                  >
                    Xaridni davom ettirish
                  </button>
                </div>
              ) : items.length === 0 ? (
                <div className="flex h-64 flex-col items-center justify-center text-center">
                  <ShoppingBag className="mb-3 h-10 w-10 text-champagne/60" />
                  <p className="font-serif text-lg font-medium">Savatingiz bo‘sh</p>
                  <p className="mt-1 text-sm text-charcoal/60 dark:text-cream/60">
                    3D manekenni kiyintiring va kiyimlarni savatga qo‘shing.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {items.map((item) => (
                    <div
                      key={`${item.id}-${item.size}`}
                      className="flex gap-3.5 rounded-2xl border border-warm-border bg-white p-3.5 dark:border-obsidian-border dark:bg-obsidian-card"
                    >
                      <div className="h-20 w-16 flex-shrink-0 overflow-hidden rounded-xl bg-beige dark:bg-obsidian-bg">
                        {item.image_url ? (
                          <img
                            src={item.image_url}
                            alt={item.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div
                            className="h-full w-full"
                            style={{ backgroundColor: item.color_hex || '#1C1917' }}
                          />
                        )}
                      </div>

                      <div className="flex flex-1 flex-col justify-between">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-semibold leading-snug">
                              {item.name}
                            </h3>
                            <p className="mt-0.5 text-xs text-charcoal/60 dark:text-cream/60">
                              {CATEGORY_LABELS[item.category] || item.category} • Razmer {item.size}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeItem(item.id, item.size)}
                            aria-label="O‘chirish"
                            className="text-charcoal/40 transition hover:text-red-500 dark:text-cream/40"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="mt-2 flex items-center justify-between">
                          <div className="flex items-center gap-2 rounded-lg border border-warm-border px-1.5 py-0.5 dark:border-obsidian-border">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, item.size, -1)}
                              className="p-1 text-charcoal/70 hover:text-charcoal dark:text-cream/70"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="min-w-[16px] text-center text-xs font-medium">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, item.size, 1)}
                              className="p-1 text-charcoal/70 hover:text-charcoal dark:text-cream/70"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>

                          <span className="text-sm font-semibold">
                            {formatUZS(Number(item.price) * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {items.length > 0 && !checkoutResult && (
              <div className="border-t border-warm-border bg-white p-6 dark:border-obsidian-border dark:bg-obsidian-card">
                {error && (
                  <div className="mb-3 rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
                    {error}
                  </div>
                )}

                <div className="mb-4 flex items-center justify-between">
                  <span className="text-sm text-charcoal/70 dark:text-cream/70">
                    Jami summa
                  </span>
                  <span className="font-serif text-2xl font-semibold">
                    {formatUZS(totalPrice)}
                  </span>
                </div>

                <button
                  type="button"
                  disabled={loading}
                  onClick={handleCheckout}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-charcoal px-5 py-3.5 text-sm font-semibold text-cream transition hover:bg-charcoal/90 disabled:opacity-60 dark:bg-champagne-dark dark:text-obsidian-bg dark:hover:bg-champagne"
                >
                  {loading ? 'Kod yaratilmoqda...' : 'Zakaz qilish'}
                </button>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
