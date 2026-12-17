export const CLOTHING_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
export const SHOE_SIZES = ['38', '39', '40', '41', '42', '43', '44', '45'];

export function calculateRecommendedSize(gender, heightCm, weightKg) {
  const h = Math.max(140, Math.min(215, Number(heightCm) || 175));
  const w = Math.max(35, Math.min(160, Number(weightKg) || 70));

  const heightMeters = h / 100;
  const bmi = w / (heightMeters * heightMeters);

  let score = 0;

  if (gender === 'female') {
    score = (h - 155) * 0.45 + (w - 48) * 0.72;
  } else {
    score = (h - 165) * 0.45 + (w - 58) * 0.68;
  }

  let size = 'M';
  if (score < 6) size = 'XS';
  else if (score < 16) size = 'S';
  else if (score < 27) size = 'M';
  else if (score < 38) size = 'L';
  else if (score < 50) size = 'XL';
  else size = 'XXL';

  const rawShoe =
    gender === 'female' ? 36 + (h - 155) * 0.16 : 39 + (h - 168) * 0.18;
  const clampedShoe = Math.max(38, Math.min(45, Math.round(rawShoe)));

  let fitNote = 'Muvozanatli klassik bichim';
  if (bmi < 19.5) fitNote = 'Ingichka / ixcham qomat';
  else if (bmi >= 25.5 && bmi < 29) fitNote = 'Atletik / kengroq yelka';
  else if (bmi >= 29) fitNote = 'Erkin / qulay bichim';

  return {
    size,
    shoeSize: String(clampedShoe),
    bmi: Number(bmi.toFixed(1)),
    fitNote,
  };
}
