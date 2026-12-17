const TRANSLATIONS = {
  uz: {
    chooseLang:
      "Assalomu alaykum! LookLab buyurtma botiga xush kelibsiz.\nIltimos, tilni tanlang:",
    askCode:
      "Zo‘r! Endi saytdan olgan buyurtma kodingizni yuboring (masalan: LL-849201):",
    invalidCode:
      "Kechirasiz, bunday buyurtma kodi topilmadi. Kodni tekshirib qaytadan yuboring.",
    alreadyUsed:
      "Ushbu buyurtma kodi allaqachon tasdiqlangan yoki bekor qilingan.",
    orderSummaryTitle: "Buyurtmangiz tafsilotlari:",
    sizeLabel: "O‘lcham",
    qtyLabel: "Soni",
    totalLabel: "Jami summa",
    confirmQuestion: "Ushbu kiyimlarni zakaz qilmoqchimisiz?",
    confirmBtn: "✅ Tasdiqlash",
    cancelBtn: "❌ Bekor qilish",
    cancelledMsg:
      "Buyurtmangiz bekor qilindi. Yangi buyurtma uchun saytdan yangi kod oling yoki /start bosing.",
    askAddress:
      "Dastavka taxminan 30–40 daqiqa bo‘ladi.\n\nIltimos, yetkazib berish manzilingizni yuboring (tuman, ko‘cha, uy/kvartira va mo‘ljal):",
    addressTooShort:
      "Iltimos, to‘liqroq yetkazib berish manzilini yozing.",
    orderAcceptedTitle: "🎉 Zakazingiz qabul qilindi!",
    deliveryTimeLabel: "Taxminiy yetkazib berish vaqti: 30–40 daqiqa",
    addressLabel: "Manzil",
    thankYou: "Xaridingiz uchun rahmat! Tez orada operatorimiz bog‘lanadi.",
    sendCodeFirst: "Iltimos, avval buyurtma kodingizni yuboring (masalan: LL-849201).",
    errorGeneric: "Xatolik yuz berdi. Iltimos, birozdan so‘ng qayta urinib ko‘ring.",
  },
  ru: {
    chooseLang:
      "Здравствуйте! Добро пожаловать в бот оформления заказов LookLab.\nПожалуйста, выберите язык:",
    askCode:
      "Отлично! Теперь отправьте код заказа, полученный на сайте (например: LL-849201):",
    invalidCode:
      "Извините, такой код заказа не найден. Проверьте код и отправьте снова.",
    alreadyUsed:
      "Этот код заказа уже подтверждён или отменён.",
    orderSummaryTitle: "Детали вашего заказа:",
    sizeLabel: "Размер",
    qtyLabel: "Кол-во",
    totalLabel: "Итого",
    confirmQuestion: "Вы хотите заказать эти вещи?",
    confirmBtn: "✅ Подтвердить (Tasdiqlash)",
    cancelBtn: "❌ Отменить (Bekor qilish)",
    cancelledMsg:
      "Ваш заказ отменён. Для нового заказа получите новый код на сайте или нажмите /start.",
    askAddress:
      "Доставка занимает примерно 30–40 минут.\n\nПожалуйста, отправьте адрес доставки (район, улица, дом/квартира и ориентир):",
    addressTooShort:
      "Пожалуйста, укажите более подробный адрес доставки.",
    orderAcceptedTitle: "🎉 Ваш заказ принят!",
    deliveryTimeLabel: "Примерное время доставки: 30–40 минут",
    addressLabel: "Адрес",
    thankYou: "Спасибо за покупку! Наш оператор скоро свяжется с вами.",
    sendCodeFirst: "Пожалуйста, сначала отправьте код заказа (например: LL-849201).",
    errorGeneric: "Произошла ошибка. Пожалуйста, попробуйте чуть позже.",
  },
  en: {
    chooseLang:
      "Welcome to the LookLab order confirmation bot!\nPlease choose your language:",
    askCode:
      "Great! Please send the order code you received on the website (e.g. LL-849201):",
    invalidCode:
      "Sorry, that order code was not found. Please check the code and try again.",
    alreadyUsed:
      "This order code has already been confirmed or cancelled.",
    orderSummaryTitle: "Your order details:",
    sizeLabel: "Size",
    qtyLabel: "Qty",
    totalLabel: "Total",
    confirmQuestion: "Would you like to order these items?",
    confirmBtn: "✅ Confirm (Tasdiqlash)",
    cancelBtn: "❌ Cancel (Bekor qilish)",
    cancelledMsg:
      "Your order has been cancelled. Get a new code from the website or press /start.",
    askAddress:
      "Delivery takes approximately 30–40 minutes.\n\nPlease send your delivery address (district, street, building/apartment, and landmark):",
    addressTooShort:
      "Please provide a more detailed delivery address.",
    orderAcceptedTitle: "🎉 Your order has been accepted!",
    deliveryTimeLabel: "Estimated delivery time: 30–40 minutes",
    addressLabel: "Address",
    thankYou: "Thank you for shopping with LookLab! We will reach out shortly.",
    sendCodeFirst: "Please send your order code first (e.g. LL-849201).",
    errorGeneric: "Something went wrong. Please try again shortly.",
  },
};

function t(lang, key) {
  const dict = TRANSLATIONS[lang] || TRANSLATIONS.uz;
  return dict[key] || TRANSLATIONS.uz[key] || key;
}

module.exports = { TRANSLATIONS, t };
