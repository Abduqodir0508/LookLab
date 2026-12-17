require('dotenv').config();
const { Telegraf, Markup } = require('telegraf');
const { createClient } = require('@supabase/supabase-js');
const { t } = require('./i18n');

const BOT_TOKEN = process.env.BOT_TOKEN;
const ADMIN_CHAT_ID = process.env.ADMIN_CHAT_ID || '2067464475';
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!BOT_TOKEN) {
  console.error('[Bot] BOT_TOKEN is missing in bot/.env');
  process.exit(1);
}

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('[Bot] SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing in bot/.env');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

const bot = new Telegraf(BOT_TOKEN);

// In-memory user session store: Map<telegramUserId, { lang, step, checkout }>
const sessions = new Map();

function getSession(userId) {
  if (!sessions.has(userId)) {
    sessions.set(userId, {
      lang: 'uz',
      step: 'choose_lang',
      checkout: null,
    });
  }
  return sessions.get(userId);
}

function formatPrice(value) {
  const num = Math.round(Number(value) || 0);
  return `${num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} so'm`;
}

function formatItemsText(items, lang) {
  const sizeLabel = t(lang, 'sizeLabel');
  const qtyLabel = t(lang, 'qtyLabel');

  return (items || [])
    .map((item, idx) => {
      const unit = Number(item.price) || 0;
      const qty = Number(item.quantity) || 1;
      const lineTotal = Number(item.subtotal || unit * qty);
      return (
        `${idx + 1}. ${item.name}\n` +
        `   • ${sizeLabel}: ${item.size || 'M'} | ${qtyLabel}: ${qty} | ${formatPrice(unit)} × ${qty} = ${formatPrice(lineTotal)}`
      );
    })
    .join('\n');
}

bot.start(async (ctx) => {
  const userId = String(ctx.from.id);
  sessions.set(userId, {
    lang: 'uz',
    step: 'choose_lang',
    checkout: null,
  });

  await ctx.reply(
    'Assalomu alaykum! / Здравствуйте! / Welcome to LookLab!\n\nTilni tanlang / Выберите язык / Choose your language:',
    Markup.inlineKeyboard([
      [Markup.button.callback("O'zbekcha 🇺🇿", 'lang:uz')],
      [Markup.button.callback('Русский 🇷🇺', 'lang:ru')],
      [Markup.button.callback('English 🇬🇧', 'lang:en')],
    ])
  );
});

bot.action(/^lang:(uz|ru|en)$/, async (ctx) => {
  const lang = ctx.match[1];
  const userId = String(ctx.from.id);
  const session = getSession(userId);
  session.lang = lang;
  session.step = 'awaiting_code';
  session.checkout = null;

  await ctx.answerCbQuery();
  await ctx.reply(t(lang, 'askCode'));
});

bot.action('order:confirm', async (ctx) => {
  const userId = String(ctx.from.id);
  const session = getSession(userId);
  const lang = session.lang || 'uz';

  await ctx.answerCbQuery();

  if (!session.checkout) {
    return ctx.reply(t(lang, 'sendCodeFirst'));
  }

  session.step = 'awaiting_address';
  return ctx.reply(t(lang, 'askAddress'));
});

bot.action('order:cancel', async (ctx) => {
  const userId = String(ctx.from.id);
  const session = getSession(userId);
  const lang = session.lang || 'uz';

  await ctx.answerCbQuery();

  if (session.checkout?.code) {
    await supabase
      .from('checkout_codes')
      .update({ status: 'cancelled' })
      .eq('code', session.checkout.code)
      .eq('status', 'pending');
  }

  session.step = 'awaiting_code';
  session.checkout = null;

  return ctx.reply(t(lang, 'cancelledMsg'));
});

bot.on('text', async (ctx) => {
  const userId = String(ctx.from.id);
  const text = String(ctx.message.text || '').trim();
  const session = getSession(userId);
  const lang = session.lang || 'uz';

  if (session.step === 'choose_lang') {
    return ctx.reply(
      'Tilni tanlang / Выберите язык / Choose your language:',
      Markup.inlineKeyboard([
        [Markup.button.callback("O'zbekcha 🇺🇿", 'lang:uz')],
        [Markup.button.callback('Русский 🇷🇺', 'lang:ru')],
        [Markup.button.callback('English 🇬🇧', 'lang:en')],
      ])
    );
  }

  if (session.step === 'awaiting_address' && session.checkout) {
    if (text.length < 5) {
      return ctx.reply(t(lang, 'addressTooShort'));
    }

    const checkout = session.checkout;
    const username = ctx.from.username ? `@${ctx.from.username}` : 'No username';

    try {
      // Re-verify checkout code is still pending
      const { data: freshCheckout, error: checkErr } = await supabase
        .from('checkout_codes')
        .select('*')
        .eq('code', checkout.code)
        .maybeSingle();

      if (checkErr) throw checkErr;
      if (!freshCheckout || freshCheckout.status !== 'pending') {
        session.step = 'awaiting_code';
        session.checkout = null;
        return ctx.reply(t(lang, 'alreadyUsed'));
      }

      // Mark checkout code as confirmed
      const { error: updateErr } = await supabase
        .from('checkout_codes')
        .update({ status: 'confirmed' })
        .eq('id', freshCheckout.id);

      if (updateErr) throw updateErr;

      // Save confirmed order in Supabase
      const { error: orderErr } = await supabase.from('orders').insert({
        order_code: freshCheckout.code,
        telegram_user_id: userId,
        telegram_username: username,
        language: lang,
        address: text,
        items: freshCheckout.items,
        total_price: freshCheckout.total_price,
        delivery_estimate: '30-40 min',
        status: 'new',
      });

      if (orderErr) throw orderErr;

      const itemsSummary = formatItemsText(freshCheckout.items, lang);
      const totalFormatted = formatPrice(freshCheckout.total_price);

      // Reply to customer
      await ctx.reply(
        `${t(lang, 'orderAcceptedTitle')}\n\n` +
          `🆔 ${freshCheckout.code}\n` +
          `📍 ${t(lang, 'addressLabel')}: ${text}\n` +
          `⏱ ${t(lang, 'deliveryTimeLabel')}\n\n` +
          `${itemsSummary}\n\n` +
          `💰 ${t(lang, 'totalLabel')}: ${totalFormatted}\n\n` +
          `${t(lang, 'thankYou')}`
      );

      // Notify Admin (@A_Husanboyev / Chat ID 2067464475)
      const adminItems = (freshCheckout.items || [])
        .map((item, idx) => {
          const unit = Number(item.price) || 0;
          const qty = Number(item.quantity) || 1;
          const lineTotal = Number(item.subtotal || unit * qty);
          return `${idx + 1}. ${item.name} (${item.category || 'Item'}) — Size: ${item.size || 'M'} | Qty: ${qty} | ${formatPrice(lineTotal)}`;
        })
        .join('\n');

      const adminMessage =
        `🛍 NEW LOOKLAB ORDER!\n\n` +
        `🆔 Order Code: ${freshCheckout.code}\n` +
        `👤 Customer: ${username} (ID: ${userId})\n` +
        `🌐 Language: ${lang.toUpperCase()}\n` +
        `📍 Delivery Address: ${text}\n` +
        `⏱ Delivery Estimate: 30–40 min\n\n` +
        `📦 Items:\n${adminItems}\n\n` +
        `💰 Total Amount: ${totalFormatted}`;

      try {
        await bot.telegram.sendMessage(ADMIN_CHAT_ID, adminMessage);
      } catch (notifyErr) {
        console.error('[Bot] Failed to notify admin:', notifyErr.message);
      }

      session.step = 'awaiting_code';
      session.checkout = null;
      return;
    } catch (err) {
      console.error('[Bot Order Confirm]', err);
      return ctx.reply(t(lang, 'errorGeneric'));
    }
  }

  // Otherwise treat text as an order code lookup
  const code = text.toUpperCase();

  try {
    const { data: checkout, error } = await supabase
      .from('checkout_codes')
      .select('*')
      .eq('code', code)
      .maybeSingle();

    if (error) throw error;

    if (!checkout) {
      return ctx.reply(t(lang, 'invalidCode'));
    }

    if (checkout.status !== 'pending') {
      return ctx.reply(t(lang, 'alreadyUsed'));
    }

    session.checkout = checkout;
    session.step = 'awaiting_confirmation';

    const itemsSummary = formatItemsText(checkout.items, lang);
    const totalFormatted = formatPrice(checkout.total_price);

    return ctx.reply(
      `${t(lang, 'orderSummaryTitle')} (${checkout.code})\n\n` +
        `${itemsSummary}\n\n` +
        `💰 ${t(lang, 'totalLabel')}: ${totalFormatted}\n\n` +
        `${t(lang, 'confirmQuestion')}`,
      Markup.inlineKeyboard([
        [
          Markup.button.callback(t(lang, 'confirmBtn'), 'order:confirm'),
          Markup.button.callback(t(lang, 'cancelBtn'), 'order:cancel'),
        ],
      ])
    );
  } catch (err) {
    console.error('[Bot Code Lookup]', err);
    return ctx.reply(t(lang, 'errorGeneric'));
  }
});

bot.launch().then(() => {
  console.log('LookLab Telegram Bot (@loklab_bot) is running...');
});

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
