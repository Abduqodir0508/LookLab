const express = require('express');
const { supabase, requireSupabase } = require('../config/supabase');
const { authenticateAdmin } = require('../middleware/auth');

const router = express.Router();

const VALID_STATUSES = ['new', 'contacted', 'completed'];

router.get('/', authenticateAdmin, async (req, res) => {
  if (!requireSupabase(res)) return;

  try {
    const { status } = req.query;
    let query = supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });

    if (status && VALID_STATUSES.includes(status)) {
      query = query.eq('status', status);
    }

    const { data, error } = await query;
    if (error) throw error;

    return res.json({ orders: data || [] });
  } catch (err) {
    console.error('[Orders GET]', err);
    return res.status(500).json({ error: err.message || 'Failed to fetch orders' });
  }
});

router.patch('/:id', authenticateAdmin, async (req, res) => {
  if (!requireSupabase(res)) return;

  try {
    const { status } = req.body || {};
    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({
        error: `Status must be one of: ${VALID_STATUSES.join(', ')}`,
      });
    }

    const { data, error } = await supabase
      .from('orders')
      .update({ status })
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) throw error;

    return res.json({ order: data });
  } catch (err) {
    console.error('[Orders PATCH]', err);
    return res.status(500).json({ error: err.message || 'Failed to update order' });
  }
});

router.delete('/:id', authenticateAdmin, async (req, res) => {
  if (!requireSupabase(res)) return;

  try {
    const { error } = await supabase
      .from('orders')
      .delete()
      .eq('id', req.params.id);

    if (error) throw error;

    return res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    console.error('[Orders DELETE]', err);
    return res.status(500).json({ error: err.message || 'Failed to delete order' });
  }
});

module.exports = router;
