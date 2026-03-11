export function parseChase(text) {
  const cardLast4 = extractCardLast4(text);
  const dateRange = extractDateRange(text);
  const year = dateRange ? parseInt(dateRange.to.slice(0, 4)) : new Date().getFullYear();

  const transactions = [];

  // Split text at ACCOUNT ACTIVITY (may have duplicated words from PDF extraction)
  const activityMatch = text.match(/ACCOUNT\s+(?:ACCOUNT\s+)?ACTIVITY\s*(?:ACTIVITY)?/);
  if (!activityMatch) return { cardLast4, dateRange, transactions };

  const activityIdx = activityMatch.index;
  const activityText = text.slice(activityIdx);

  // Find sections (handle possible duplicate words)
  const paymentsMatch = activityText.match(/PAYMENTS\s+(?:PAYMENTS\s+)?AND\s+(?:AND\s+)?OTHER\s+(?:OTHER\s+)?CREDITS?\s*(?:CREDITS?)?/i);
  const purchaseMatch = activityText.match(/PURCHASE\s*S?/i);
  const interestMatch = activityText.match(/INTEREST\s+(?:INTEREST\s+)?CHARGE/i);
  const totalsMatch = activityText.match(/Totals\s+Year-to-Date/i);

  const paymentsIdx = paymentsMatch ? paymentsMatch.index : -1;
  const purchaseIdx = purchaseMatch ? purchaseMatch.index : -1;
  const interestIdx = interestMatch ? interestMatch.index : -1;
  const totalsIdx = totalsMatch ? totalsMatch.index : -1;

  // Determine end boundary
  const endIdx = interestIdx !== -1
    ? interestIdx
    : totalsIdx !== -1
      ? totalsIdx
      : activityText.length;

  // Parse payments section (credits)
  if (paymentsIdx !== -1 && purchaseIdx !== -1) {
    const paymentsText = activityText.slice(paymentsIdx, purchaseIdx);
    parseSection(paymentsText, year, dateRange, true, transactions);
  }

  // Parse purchase section
  if (purchaseIdx !== -1) {
    const purchaseText = activityText.slice(purchaseIdx, endIdx);
    parseSection(purchaseText, year, dateRange, false, transactions);
  }

  return { cardLast4, dateRange, transactions };
}

function parseSection(sectionText, year, dateRange, isCredit, transactions) {
  const linePattern = /(\d{2}\/\d{2})\s+(.+?)\s+(-?[\d,]+\.\d{2})\b/g;
  let match;

  while ((match = linePattern.exec(sectionText)) !== null) {
    const [, mmdd, merchantRaw, amountStr] = match;

    // Skip header-like lines
    if (merchantRaw.includes('Year-to-Date') || merchantRaw.includes('Total fees')) continue;

    const amount = Math.abs(parseFloat(amountStr.replace(/,/g, '')));
    const merchant = merchantRaw.trim();
    const date = resolveDate(mmdd, year, dateRange);

    transactions.push({
      date,
      merchant,
      amount,
      isCredit,
    });
  }
}

function extractCardLast4(text) {
  const match = text.match(/Account\s*Number[:\s]+XXXX\s*XXXX\s*XXXX\s*(\d{4})/i);
  return match ? match[1] : null;
}

function extractDateRange(text) {
  const match = text.match(/Opening\/Closing\s+Date\s+(\d{2})\/(\d{2})\/(\d{2})\s*-\s*(\d{2})\/(\d{2})\/(\d{2})/i);
  if (!match) return null;
  const [, m1, d1, y1, m2, d2, y2] = match;
  return {
    from: `20${y1}-${m1}-${d1}`,
    to: `20${y2}-${m2}-${d2}`,
  };
}

function resolveDate(mmdd, year, dateRange) {
  const [mm, dd] = mmdd.split('/');
  const month = parseInt(mm);

  let txYear = year;
  if (dateRange) {
    const closingMonth = parseInt(dateRange.to.slice(5, 7));
    if (month > closingMonth && month >= 10 && closingMonth <= 3) {
      txYear = year - 1;
    }
  }

  return `${txYear}-${mm}-${dd}`;
}
