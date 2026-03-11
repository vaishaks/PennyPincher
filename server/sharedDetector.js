const SHARED_MERCHANTS = [
  'hotel', 'airbnb', 'vrbo', 'resort', 'rental car', 'rent-a-car',
];

export function detectShared({ merchant, amount, category }) {
  const lower = merchant.toLowerCase();

  // Strong signals: merchant-based
  for (const keyword of SHARED_MERCHANTS) {
    if (lower.includes(keyword)) {
      return { isShared: true, confidence: 'strong', reason: `Merchant matches "${keyword}"`, mySharePercent: 50 };
    }
  }

  // Strong: Travel or Eating Out over $80
  if ((category === 'Travel' || category === 'Eating Out') && amount > 80) {
    return { isShared: true, confidence: 'strong', reason: `${category} over $80`, mySharePercent: 50 };
  }

  // Strong: Dining over $60
  if (category === 'Eating Out' && amount > 60) {
    return { isShared: true, confidence: 'strong', reason: 'Dining over $60', mySharePercent: 50 };
  }

  // Strong: Round numbers over $200
  if (amount > 200 && amount % 1 === 0) {
    return { isShared: true, confidence: 'strong', reason: 'Round number over $200', mySharePercent: 50 };
  }

  // Moderate: Eating Out $40-$60
  if (category === 'Eating Out' && amount >= 40 && amount <= 60) {
    return { isShared: true, confidence: 'moderate', reason: 'Dining $40-$60', mySharePercent: 50 };
  }

  // Moderate: Travel-adjacent > $50
  if (category === 'Travel' && amount > 50) {
    return { isShared: true, confidence: 'moderate', reason: 'Travel charge over $50', mySharePercent: 50 };
  }

  return { isShared: false, confidence: null, reason: null, mySharePercent: 100 };
}
