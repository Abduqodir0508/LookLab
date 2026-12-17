const express = require('express');
const crypto = require('crypto');
const { supabase, requireSupabase } = require('../config/supabase');

const router = express.Router();

function generateCode() {
  const num = crypto.randomInt(100000, 999999);
  return `LL-${num}`;
}

router.post('/', async (req, res) => {
  if (!requireSupabase(res)) return;

  try {
    const { items } = req.body || {};

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Your cart is empty' });
    }

    // Fetch current products from Supabase to verify authoritative prices & details
    const productIds = items
      .map((item) => item.productId || item.id)
      .filter(Boolean);

    let productMap = new Map();
    if (productIds.length > 0) {
      const { data: dbProducts, error: prodErr } = await supabase
        .from('products')
        .select('id, name, category, price, color_name, color_hex, image_url')
        .in('id', productIds);

      if (prodErr) throw prodErr;
      productMap = new Map((dbProducts || []).map((p) => [p.id, p]));
    }

    const normalizedItems = [];
    let totalPrice = 0;

    for (const rawItem of items) {
      const pid = rawItem.productId || rawItem.id;
      const dbProduct = pid ? productMap.get(pid) : null;

      const quantity = Math.max(1, parseInt(rawItem.quantity, 10) || 1);
      const unitPrice = dbProduct
        ? Number(dbProduct.price)
        : Number(rawItem.price) || 0;

      const itemEntry = {
        productId: pid || null,
        name: dbProduct ? dbProduct.name : String(rawItem.name || 'Garment'),
        category: dbProduct ? dbProduct.category : String(rawItem.category || 'Tops'),
        size: String(rawItem.size || 'M'),
        color_name: dbProduct ? dbProduct.color_name : String(rawItem.color_name || ''),
        color_hex: dbProduct ? dbProduct.color_hex : String(rawItem.color_hex || '#1C1917'),
        image_url: dbProduct ? dbProduct.image_url : String(rawItem.image_url || ''),
        quantity,
        price: unitPrice,
        subtotal: Number((unitPrice * quantity).toFixed(2)),
      };

      totalPrice += itemEntry.subtotal;
      normalizedItems.push(itemEntry);
    }

    totalPrice = Number(totalPrice.toFixed(2));

    // Generate unique LL-XXXXXX code
    let code = generateCode();
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const { data: existing } = await supabase
        .from('checkout_codes')
        .select('id')
        .eq('code', code)
        .maybeSingle();
      if (!existing) break;
      code = generateCode();
    }

    const { data: created, error: insertError } = await supabase
      .from('checkout_codes')
      .insert({
        code,
        items: normalizedItems,
        total_price: totalPrice,
        status: 'pending',
      })
      .select()
      .single();

    if (insertError) throw insertError;

    return res.status(201).json({
      id: created.id,
      code: created.code,
      items: created.items,
      total_price: Number(created.total_price),
      status: created.status,
      bot_username: 'loklab_bot',
      bot_url: 'https://t.me/loklab_bot',
    });
  } catch (err) {
    console.error('[Checkout POST]', err);
    return res.status(500).json({ error: err.message || 'Failed to create checkout code' });
  }
});

router.get('/:code', async (req, res) => {
  if (!requireSupabase(res)) return;

  try {
    const code = String(req.params.code || '').trim().toUpperCase();
    const { data, error } = await supabase
      .from('checkout_codes')
      .select('*')
      .eq('code', code)
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      return res.status(404).json({ error: 'Checkout code not found' });
    }

    return res.json({ checkout: data });
  } catch (err) {
    console.error('[Checkout GET]', err);
    return res.status(500).json({ error: err.message || 'Failed to look up checkout code' });
  }
});

module.exports = router;
