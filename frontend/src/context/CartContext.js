'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('looklab-cart');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setItems(parsed);
      }
    } catch {
      // Ignore corrupt localStorage
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem('looklab-cart', JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  const addItem = (product, size = 'M') => {
    setItems((prev) => {
      const existingIndex = prev.findIndex(
        (entry) => entry.id === product.id && entry.size === size
      );
      if (existingIndex > -1) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: updated[existingIndex].quantity + 1,
        };
        return updated;
      }
      return [
        ...prev,
        {
          id: product.id,
          name: product.name,
          category: product.category,
          price: Number(product.price) || 0,
          color_name: product.color_name || '',
          color_hex: product.color_hex || '#1C1917',
          image_url: product.image_url || '',
          size,
          quantity: 1,
        },
      ];
    });
  };

  const addLook = (equippedMap, clothingSize, shoeSize) => {
    const entries = Object.values(equippedMap).filter(Boolean);
    entries.forEach((product) => {
      const chosenSize = product.category === 'Shoes' ? shoeSize : clothingSize;
      addItem(product, chosenSize);
    });
    if (entries.length > 0) {
      setIsOpen(true);
    }
  };

  const updateQuantity = (id, size, delta) => {
    setItems((prev) =>
      prev
        .map((item) => {
          if (item.id === id && item.size === size) {
            const nextQty = item.quantity + delta;
            return nextQty > 0 ? { ...item, quantity: nextQty } : null;
          }
          return item;
        })
        .filter(Boolean)
    );
  };

  const removeItem = (id, size) => {
    setItems((prev) => prev.filter((item) => !(item.id === id && item.size === size)));
  };

  const clearCart = () => setItems([]);

  const totalCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const totalPrice = useMemo(
    () =>
      Number(
        items
          .reduce((sum, item) => sum + Number(item.price) * item.quantity, 0)
          .toFixed(2)
      ),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        isOpen,
        setIsOpen,
        addItem,
        addLook,
        updateQuantity,
        removeItem,
        clearCart,
        totalCount,
        totalPrice,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
