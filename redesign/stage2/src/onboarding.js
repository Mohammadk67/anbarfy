// Portable domain logic for Stage 2 onboarding.
// The six archetype codes are internal data-engineering language only.
// They must never be returned to ordinary customer users; the customer API
// exposes only the familiar trade name and plain-Persian feature previews.

export const QUESTIONS = {
  fitsVehicle: 'باید مشخص باشد هر کالا برای چه خودرو یا دستگاهی مناسب است؟',
  hasSerial: 'برای هر کالا شماره سریال یا گارانتی جدا نگه می‌دارید؟',
  hasExpiry: 'کالاها تاریخ انقضا دارند؟',
  hasVariants: 'یک کالا رنگ، اندازه یا مدل‌های مختلف دارد؟',
  soldByMeasure: 'کالا را با وزن، حجم یا طول می‌فروشید یا آن را برش می‌زنید؟',
  deliveryInstall: 'برای مشتری تحویل یا نصب انجام می‌دهید؟',
  wholesaleSales: 'به مغازه‌ها هم به صورت عمده می‌فروشید؟'
};

export const TRADES = [
  { id: 'auto-parts', label: 'قطعه‌فروشی خودرو', example: 'لنت، فیلتر، کمک‌فنر و لوازم یدکی', icon: 'car', archetype: 'compatibility', questions: ['fitsVehicle', 'hasSerial', 'wholesaleSales'] },
  { id: 'paint', label: 'رنگ‌فروشی', example: 'رنگ ساختمان، تینر و ابزار رنگ', icon: 'paintRoller', archetype: 'measured', questions: ['hasVariants', 'soldByMeasure', 'hasExpiry'] },
  { id: 'furniture', label: 'مبلمان و دکوراسیون', example: 'مبل، میز، کمد و کالای حجیم', icon: 'sofa', archetype: 'variant', questions: ['hasVariants', 'deliveryInstall', 'wholesaleSales'] },
  { id: 'grocery', label: 'سوپرمارکت و مواد غذایی', example: 'خوراکی، نوشیدنی و کالای مصرفی', icon: 'shoppingBasket', archetype: 'batch_expiry', questions: ['hasExpiry', 'hasVariants', 'wholesaleSales'] },
  { id: 'clothing', label: 'پوشاک و کفش', example: 'لباس و کفش با سایز و رنگ مختلف', icon: 'shirt', archetype: 'variant', questions: ['hasVariants', 'wholesaleSales'] },
  { id: 'home-appliances', label: 'لوازم خانگی و برقی', example: 'یخچال، لباسشویی و وسایل برقی', icon: 'refrigerator', archetype: 'serial', questions: ['hasSerial', 'deliveryInstall', 'hasVariants'] },
  { id: 'mobile-digital', label: 'موبایل و کالای دیجیتال', example: 'گوشی، لپ‌تاپ و لوازم جانبی', icon: 'smartphone', archetype: 'serial', questions: ['hasSerial', 'hasVariants', 'wholesaleSales'] },
  { id: 'tools', label: 'ابزار و یراق', example: 'ابزار دستی، برقی و یراق‌آلات', icon: 'wrench', archetype: 'standard', questions: ['hasVariants', 'hasSerial', 'wholesaleSales'] },
  { id: 'cosmetics', label: 'آرایشی و بهداشتی', example: 'لوازم آرایشی، بهداشتی و مراقبتی', icon: 'sparkles', archetype: 'batch_expiry', questions: ['hasExpiry', 'hasVariants', 'wholesaleSales'] },
  { id: 'building-materials', label: 'مصالح و تجهیزات ساختمان', example: 'سیمان، لوله، کابل و مصالح', icon: 'brickWall', archetype: 'measured', questions: ['soldByMeasure', 'deliveryInstall', 'wholesaleSales'] },
  { id: 'general', label: 'شروع ساده و عمومی', example: 'برای بیشتر مغازه‌ها و انبارهای کوچک', icon: 'store', archetype: 'standard', questions: ['hasVariants', 'hasExpiry', 'wholesaleSales'] },
  { id: 'other', label: 'کسب‌وکار من در فهرست نیست', example: 'با چند پرسش ساده تنظیم می‌شود', icon: 'circleHelp', archetype: 'standard', questions: ['fitsVehicle', 'hasExpiry', 'hasVariants', 'soldByMeasure'] }
];

const ARCHETYPE_FEATURES = {
  standard: { barcode: true, lowStockAlerts: true },
  variant: { barcode: true, lowStockAlerts: true, variants: true },
  batch_expiry: { barcode: true, lowStockAlerts: true, batch: true, expiry: true },
  serial: { barcode: true, lowStockAlerts: true, serial: true, warranty: true },
  measured: { barcode: true, lowStockAlerts: true, measuredUnits: true, unitConversion: true },
  compatibility: { barcode: true, lowStockAlerts: true, technicalCode: true, compatibility: true, substitutes: true }
};

const FEATURE_PREVIEW = {
  barcode: 'کد و بارکد کالا',
  lowStockAlerts: 'هشدار کم شدن موجودی',
  variants: 'رنگ، اندازه و مدل‌های مختلف یک کالا',
  batch: 'ثبت سری ساخت کالا',
  expiry: 'تاریخ انقضا و هشدار نزدیک شدن آن',
  serial: 'شماره سریال جدا برای هر کالا',
  warranty: 'گارانتی و سابقه هر کالا',
  measuredUnits: 'فروش با وزن، حجم یا طول',
  unitConversion: 'تبدیل واحد خرید و فروش',
  technicalCode: 'شماره فنی قطعه',
  compatibility: 'مشخص کردن خودرو یا دستگاه مناسب هر قطعه',
  substitutes: 'پیدا کردن قطعه جایگزین',
  delivery: 'تحویل به مشتری',
  installation: 'نصب برای مشتری',
  wholesale: 'فروش عمده به مغازه‌ها',
  bulky: 'کالای حجیم و زمان‌بندی تحویل'
};

export class OnboardingValidationError extends Error {}

function cleanTradeLabel(value) {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string') throw new OnboardingValidationError('نام کسب‌وکار معتبر نیست');
  const v = value.trim().replace(/\s+/g, ' ');
  if (v.length < 2 || v.length > 80) throw new OnboardingValidationError('نام کسب‌وکار معتبر نیست');
  return v;
}

// Validates the exact answer set for the chosen trade and derives the
// internal profile on the server. Any client-supplied profile is ignored
// by callers because it is not part of the accepted input shape.
export function resolveOnboarding(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new OnboardingValidationError('داده راه‌اندازی معتبر نیست');
  }
  for (const key of Object.keys(input)) {
    if (!['tradeId', 'tradeLabel', 'answers'].includes(key)) {
      throw new OnboardingValidationError('فیلد ناشناخته ارسال شده است');
    }
  }
  const trade = TRADES.find(t => t.id === input.tradeId);
  if (!trade) throw new OnboardingValidationError('نوع کسب‌وکار معتبر نیست');
  const tradeLabel = cleanTradeLabel(input.tradeLabel);
  if (trade.id !== 'other' && tradeLabel) {
    throw new OnboardingValidationError('نام دستی فقط برای کسب‌وکار خارج از فهرست است');
  }
  const answers = input.answers;
  if (!answers || typeof answers !== 'object' || Array.isArray(answers)) {
    throw new OnboardingValidationError('پاسخ پرسش‌ها معتبر نیست');
  }
  const expected = [...trade.questions].sort();
  const received = Object.keys(answers).sort();
  if (JSON.stringify(expected) !== JSON.stringify(received)) {
    throw new OnboardingValidationError('به همه پرسش‌های همین کسب‌وکار پاسخ دهید');
  }
  for (const q of trade.questions) {
    if (typeof answers[q] !== 'boolean') throw new OnboardingValidationError('پاسخ هر پرسش باید بله یا خیر باشد');
  }

  let archetype = trade.archetype;
  // For the simple/general and not-listed paths, plain answers choose the
  // internal profile. Named trades keep their dominant inventory behaviour
  // and answers only switch optional features, so a mixed business is not
  // forced into a wrong template.
  if (trade.id === 'general' || trade.id === 'other') {
    if (answers.fitsVehicle) archetype = 'compatibility';
    else if (answers.hasExpiry) archetype = 'batch_expiry';
    else if (answers.soldByMeasure) archetype = 'measured';
    else if (answers.hasVariants) archetype = 'variant';
    else archetype = 'standard';
  }

  const features = { ...ARCHETYPE_FEATURES[archetype] };
  const labels = [];
  if (answers.fitsVehicle) { features.compatibility = true; features.technicalCode = true; }
  if (answers.hasSerial) { features.serial = true; features.warranty = true; }
  if (answers.hasExpiry) { features.expiry = true; features.batch = true; }
  if (answers.hasVariants) features.variants = true;
  if (answers.soldByMeasure) { features.measuredUnits = true; features.unitConversion = true; }
  if (answers.deliveryInstall) { features.delivery = true; labels.push('delivery_installation'); }
  if (answers.wholesaleSales) { features.wholesale = true; labels.push('wholesale'); }
  if (trade.id === 'furniture') { features.bulky = true; labels.push('bulky'); }
  if (trade.id === 'paint' && answers.hasVariants) features.colorVariants = true;

  const preview = Object.keys(features)
    .filter(k => features[k] && FEATURE_PREVIEW[k])
    .map(k => FEATURE_PREVIEW[k]);

  return {
    tradeId: trade.id,
    tradeLabel: tradeLabel || trade.label,
    answers: { ...answers },
    archetype,
    labels,
    features,
    preview
  };
}

export function publicCatalog() {
  return {
    trades: TRADES.map(t => ({
      id: t.id,
      label: t.label,
      example: t.example,
      icon: t.icon,
      questions: t.questions.map(id => ({ id, text: QUESTIONS[id] }))
    }))
  };
}

export function previewForFeatures(features) {
  return Object.keys(features || {})
    .filter(k => features[k] && FEATURE_PREVIEW[k])
    .map(k => FEATURE_PREVIEW[k]);
}
