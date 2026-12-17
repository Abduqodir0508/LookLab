const express = require('express');
const multer = require('multer');
const crypto = require('crypto');
const path = require('path');
const { supabase, requireSupabase } = require('../config/supabase');
const { authenticateAdmin } = require('../middleware/auth');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
    if (!allowed.includes(file.mimetype)) {
      return cb(new Error('Only JPG, PNG, WebP, or AVIF images are allowed'));
    }
    return cb(null, true);
  },
});

router.post('/', authenticateAdmin, upload.single('image'), async (req, res) => {
  if (!requireSupabase(res)) return;

  if (!req.file) {
    return res.status(400).json({ error: 'No image file provided' });
  }

  try {
    const ext = path.extname(req.file.originalname) || '.jpg';
    const fileName = `products/${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;

    const { error: uploadError } = await supabase.storage
      .from('product-images')
      .upload(fileName, req.file.buffer, {
        contentType: req.file.mimetype,
        upsert: false,
      });

    if (uploadError) throw uploadError;

    const { data: publicUrlData } = supabase.storage
      .from('product-images')
      .getPublicUrl(fileName);

    return res.status(201).json({
      url: publicUrlData.publicUrl,
      path: fileName,
    });
  } catch (err) {
    console.error('[Upload POST]', err);
    return res.status(500).json({ error: err.message || 'Image upload failed' });
  }
});

module.exports = router;
