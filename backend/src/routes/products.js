const express = require('express');
const { supabase, requireSupabase } = require('../config/supabase');
const { authenticateAdmin } = require('../middleware/auth');

const router = express.Router();

const VALID_CATEGORIES = ['Tops', 'Outerwear', 'Bottoms', 'Shoes'];

function normalizeSizes(sizes) {
  if (Array.isArray(sizes)) return sizes;
  if (typeof sizes === 'string') {
    try {
      const parsed = JSON.parse(sizes);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      return sizes
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }
  return ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
}

router.get('/', async (req, res) => {
  if (!requireSupabase(res)) return;

  try {
    const { category, search } = req.query;
    let query = supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false });

    if (category && category !== 'All') {
      query = query.eq('category', category);
    }

    if (search) {
      query = query.ilike('name', `%${search}%`);
    }

    const { data, error } = await query;
    if (error) throw error;

    return res.json({ products: data || [] });
  } catch (err) {
    console.error('[Products GET]', err);
    return res.status(500).json({ error: err.message || 'Failed to fetch products' });
  }
});

router.get('/:id', async (req, res) => {
  if (!requireSupabase(res)) return;

  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('id', req.params.id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return res.status(404).json({ error: 'Product not found' });
      }
      throw error;
    }

    return res.json({ product: data });
  } catch (err) {
    console.error('[Product GET]', err);
    return res.status(500).json({ error: err.message || 'Failed to fetch product' });
  }
});

router.post('/', authenticateAdmin, async (req, res) => {
  if (!requireSupabase(res)) return;

  try {
    const {
      name,
      category,
      price,
      color_name,
      color_hex,
      sizes,
      image_url,
      description,
      material_preset,
    } = req.body || {};

    if (!name || !category || price === undefined || price === null) {
      return res.status(400).json({ error: 'Name, category, and price are required' });
    }

    if (!VALID_CATEGORIES.includes(category)) {
      return res.status(400).json({
        error: `Category must be one of: ${VALID_CATEGORIES.join(', ')}`,
      });
    }

    const numericPrice = Number(price);
    if (Number.isNaN(numericPrice) || numericPrice < 0) {
      return res.status(400).json({ error: 'Price must be a non-negative number' });
    }

    const payload = {
      name: String(name).trim(),
      category,
      price: numericPrice,
      color_name: color_name ? String(color_name).trim() : 'Black',
      color_hex: color_hex ? String(color_hex).trim() : '#1C1917',
      sizes: normalizeSizes(sizes),
      image_url: image_url ? String(image_url).trim() : '',
      description: description ? String(description).trim() : '',
      material_preset: material_preset ? String(material_preset).trim() : 'cotton',
    };

    const { data, error } = await supabase
      .from('products')
      .insert(payload)
      .select()
      .single();

    if (error) throw error;

    return res.status(201).json({ product: data });
  } catch (err) {
    console.error('[Product POST]', err);
    return res.status(500).json({ error: err.message || 'Failed to create product' });
  }
});

router.put('/:id', authenticateAdmin, async (req, res) => {
  if (!requireSupabase(res)) return;

  try {
    const {
      name,
      category,
      price,
      color_name,
      color_hex,
      sizes,
      image_url,
      description,
      material_preset,
    } = req.body || {};

    const updates = {};
    if (name !== undefined) updates.name = String(name).trim();
    if (category !== undefined) {
      if (!VALID_CATEGORIES.includes(category)) {
        return res.status(400).json({
          error: `Category must be one of: ${VALID_CATEGORIES.join(', ')}`,
        });
      }
      updates.category = category;
    }
    if (price !== undefined) {
      const numericPrice = Number(price);
      if (Number.isNaN(numericPrice) || numericPrice < 0) {
        return res.status(400).json({ error: 'Price must be a non-negative number' });
      }
      updates.price = numericPrice;
    }
    if (color_name !== undefined) updates.color_name = String(color_name).trim();
    if (color_hex !== undefined) updates.color_hex = String(color_hex).trim();
    if (sizes !== undefined) updates.sizes = normalizeSizes(sizes);
    if (image_url !== undefined) updates.image_url = String(image_url).trim();
    if (description !== undefined) updates.description = String(description).trim();
    if (material_preset !== undefined) updates.material_preset = String(material_preset).trim();

    const { data, error } = await supabase
      .from('products')
      .update(updates)
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) throw error;

    return res.json({ product: data });
  } catch (err) {
    console.error('[Product PUT]', err);
    return res.status(500).json({ error: err.message || 'Failed to update product' });
  }
});

router.delete('/:id', authenticateAdmin, async (req, res) => {
  if (!requireSupabase(res)) return;

  try {
    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', req.params.id);

    if (error) throw error;

    return res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    console.error('[Product DELETE]', err);
    return res.status(500).json({ error: err.message || 'Failed to delete product' });
  }
});

module.exports = router;
