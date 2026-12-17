'use client';

import Link from 'next/link';
import { Moon, ShoppingBag, ShieldCheck, Sparkles, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useCart } from '../context/CartContext';

export default function Navbar() {
  const { theme, toggleTheme } = useTheme();
  const { totalCount, setIsOpen } = useCart();

  return (
    <header className="sticky top-0 z-40 border-b border-warm-border bg-cream/90 backdrop-blur-md dark:border-obsidian-border dark:bg-obsidian-bg/90">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-full border border-champagne/40 bg-beige dark:border-champagne-dark/40 dark:bg-obsidian-card">
            <Sparkles className="h-4 w-4 text-champagne dark:text-champagne-dark" />
          </div>
          <div>
            <span className="font-serif text-xl font-semibold tracking-wide text-charcoal dark:text-cream">
              LookLab
            </span>
            <span className="ml-2 hidden text-[11px] uppercase tracking-[0.2em] text-champagne dark:text-champagne-dark sm:inline">
              3D Atelye
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/"
            className="rounded-full px-3.5 py-1.5 text-sm font-medium text-charcoal/80 transition hover:bg-beige hover:text-charcoal dark:text-cream/80 dark:hover:bg-obsidian-card dark:hover:text-cream"
          >
            3D Studiya
          </Link>

          <Link
            href="/admin"
            className="flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium text-charcoal/80 transition hover:bg-beige hover:text-charcoal dark:text-cream/80 dark:hover:bg-obsidian-card dark:hover:text-cream"
          >
            <ShieldCheck className="h-4 w-4 text-champagne dark:text-champagne-dark" />
            <span className="hidden sm:inline">Admin</span>
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Yorug‘ va qorong‘i rejimni almashtirish"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-warm-border bg-white text-charcoal transition hover:border-champagne dark:border-obsidian-border dark:bg-obsidian-card dark:text-cream dark:hover:border-champagne-dark"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-champagne-dark" />
            ) : (
              <Moon className="h-4 w-4 text-charcoal" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="relative flex items-center gap-2 rounded-full border border-charcoal bg-charcoal px-4 py-2 text-xs font-medium uppercase tracking-wider text-cream transition hover:bg-charcoal/90 dark:border-champagne-dark dark:bg-champagne-dark dark:text-obsidian-bg dark:hover:bg-champagne"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Savat</span>
            {totalCount > 0 && (
              <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-champagne px-1.5 text-[11px] font-semibold text-charcoal dark:bg-obsidian-bg dark:text-cream">
                {totalCount}
              </span>
            )}
          </button>
        </nav>
      </div>
    </header>
  );
}
