import { Cormorant_Garamond, Inter } from 'next/font/google';
import './globals.css';
import { ThemeProvider } from '../context/ThemeContext';
import { CartProvider } from '../context/CartContext';
import Navbar from '../components/Navbar';
import CartDrawer from '../components/CartDrawer';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
});

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-cormorant',
});

export const metadata = {
  title: 'LookLab — 3D Virtual Kiyinish Studiyasi',
  description:
    'Hashamatli minimalist 3D virtual kiyinish xonasi, aqlli razmer tanlash va zamonaviy lookbook.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="uz" className={`${inter.variable} ${cormorant.variable}`} suppressHydrationWarning>
      <body className="min-h-screen bg-cream font-sans text-charcoal antialiased dark:bg-obsidian-bg dark:text-cream">
        <ThemeProvider>
          <CartProvider>
            <Navbar />
            <main>{children}</main>
            <CartDrawer />
          </CartProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
