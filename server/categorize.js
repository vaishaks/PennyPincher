const CATEGORY_KEYWORDS = [
  ['Groceries', [
    'whole foods', 'trader joe', 'safeway', 'costco', 'kroger', 'instacart',
    'mayuri foods', 'wholefds',
  ]],
  ['Eating Out', [
    'doordash', 'uber eats', 'grubhub', 'restaurant', 'restauran', 'cafe',
    'starbucks', 'shake shack', 'qdoba', 'happy lemon', 'bindaas',
    'momi indian', 'camp west', 'pioneer grill', 'merchants cafe',
    'storyville coffee', 'flanagans', 'kaneo', 'pink door',
    'panda express',
  ]],
  ['Transportation', [
    'uber ', 'uber*', 'lyft', 'parking', 'toll', '76 -', 'shell oil',
    'gas ', 'paybyphone', '7-eleven',
  ]],
  ['Shopping', [
    'amazon', 'amzn', 'levi', 'nike', 'seattle team shop', 'retail',
    'mountain to sound outfitt', 'nyx*smartecarte', 'apple.com/bill',
  ]],
  ['Entertainment', [
    'netflix', 'streaming', 'spotify', 'hulu', 'audible', 'kindle',
    'prime video', 'calm.com', 'peloton', 'birdfy', 'yetchstore',
    'sp birdfy',
  ]],
  ['Health & Wellness', [
    'pharmacy', 'gym', 'doctor', 'ymca', 'cvs', 'walgreens', 'whoop',
  ]],
  ['Home & Utilities', [
    'rent ', 'electric', 'internet', 'seattle public utilities',
    'simplisafe', 'quantum fiber', 'sleepnumber',
  ]],
  ['Travel', [
    'hotel', 'flight', 'airbnb', 'vrbo', 'alaska air', 'avis rent',
    'fairmont', 'stevens pass', 'bellevue badminton',
  ]],
  ['Business & Professional', [
    'software', 'office', 'vfs services', 'amazon web services',
  ]],
  ['Education', [
    'course', 'book', 'tuition', 'udemy',
  ]],
];

export function categorize(merchant) {
  const lower = merchant.toLowerCase();
  for (const [category, keywords] of CATEGORY_KEYWORDS) {
    for (const keyword of keywords) {
      if (lower.includes(keyword)) {
        return category;
      }
    }
  }
  return 'Other';
}
