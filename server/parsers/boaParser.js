const MONTHS = {
  January: '01', February: '02', March: '03', April: '04',
  May: '05', June: '06', July: '07', August: '08',
  September: '09', October: '10', November: '11', December: '12',
};

export function parseBoa(text) {
  const cardLast4 = extractCardLast4(text);
  const dateRange = extractDateRange(text);
  const year = dateRange ? parseInt(dateRange.to.slice(0, 4)) : new Date().getFullYear();

  const transactions = [];

  const lines = text.split('\n');

  // Find section boundaries by scanning lines
  let paymentsStart = -1;
  let purchasesStart = -1;
  let feesStart = -1;
  let interestStart = -1;

  // Look for section headers in the Transactions area (after "Transactions" header,
  // not the summary area at the top)
  let inTransactionsArea = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line === 'Transactions') {
      inTransactionsArea = true;
      continue;
    }
    if (!inTransactionsArea) continue;

    if (line === 'Payments and Other Credits') {
      paymentsStart = i + 1;
    } else if (line === 'Purchases and Adjustments') {
      purchasesStart = i + 1;
    } else if (line.startsWith('Fees')) {
      feesStart = i + 1;
    } else if (line.startsWith('Interest Charged') || line.match(/^TOTAL INTEREST/)) {
      if (interestStart === -1) interestStart = i;
    }
  }

  // Parse payments section
  if (paymentsStart !== -1) {
    const endPay = purchasesStart !== -1 ? purchasesStart - 1 : (feesStart !== -1 ? feesStart - 1 : lines.length);
    parseBoaPayments(lines, paymentsStart, endPay, year, dateRange, transactions);
  }

  // Parse purchases section (may appear multiple times across pages)
  if (purchasesStart !== -1) {
    const endPurch = feesStart !== -1 ? feesStart - 1 : (interestStart !== -1 ? interestStart : lines.length);
    parseBoaPurchases(lines, purchasesStart, endPurch, year, dateRange, transactions);
  }

  return { cardLast4, dateRange, transactions };
}

// Purchase lines: MM/DD  MM/DD  description  [city  state]  refNum  acctNum  amount
// Amount is on the same line.
const PURCHASE_PATTERN = /^(\d{2}\/\d{2})\s+(\d{2}\/\d{2})\s+(.+?)\s+(\d{3,4})\s+(\d{4})\s+([\d,]+\.\d{2})\s*$/;
// Some lines have only acctNum (no refNum), e.g., ANNUAL FEE
const PURCHASE_PATTERN_NO_REF = /^(\d{2}\/\d{2})\s+(\d{2}\/\d{2})\s+(.+?)\s+(\d{4})\s+([\d,]+\.\d{2})\s*$/;

function parseBoaPurchases(lines, start, end, year, dateRange, transactions) {
  for (let i = start; i < end; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    if (line.includes('TOTAL ') || line.includes('THIS PERIOD')) continue;
    if (line === 'Purchases and Adjustments') continue; // repeated header across pages
    // Skip continuation lines (don't start with MM/DD)
    if (!line.match(/^\d{2}\/\d{2}/)) continue;
    // Skip interest lines
    if (line.includes('INTEREST CHARGED')) continue;

    let match = line.match(PURCHASE_PATTERN);
    if (!match) match = line.match(PURCHASE_PATTERN_NO_REF);
    if (!match) continue;

    // Determine which pattern matched
    let txDate, merchantRaw, amountStr;
    if (match.length === 7) {
      // Full pattern with refNum
      [, txDate, , merchantRaw, , , amountStr] = match;
    } else {
      // Pattern without refNum
      [, txDate, , merchantRaw, , amountStr] = match;
    }

    const amount = parseFloat(amountStr.replace(/,/g, ''));
    const merchant = merchantRaw.trim();
    const date = resolveBoaDate(txDate, year, dateRange);

    transactions.push({
      date,
      merchant,
      amount,
      isCredit: false,
    });
  }
}

// Payment lines: the transaction date line has no amount, amount is on the next line
// e.g., "02/02  02/02  ONLINE/MOBILE RECURRING  9788  8712  "
//        "- 4,197.43"
const PAYMENT_DATE_PATTERN = /^(\d{2}\/\d{2})\s+(\d{2}\/\d{2})\s+(.+?)\s+(\d{3,4})\s+(\d{4})\s*$/;

function parseBoaPayments(lines, start, end, year, dateRange, transactions) {
  for (let i = start; i < end; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    if (line.includes('TOTAL ') || line.includes('THIS PERIOD')) continue;

    const match = line.match(PAYMENT_DATE_PATTERN);
    if (!match) continue;

    const [, txDate, , merchantRaw] = match;

    // Look for amount on the next line
    let amountStr = null;
    for (let j = i + 1; j < Math.min(i + 3, end); j++) {
      const nextLine = lines[j].trim();
      const amtMatch = nextLine.match(/^-\s*([\d,]+\.\d{2})\s*$/);
      if (amtMatch) {
        amountStr = amtMatch[1];
        break;
      }
    }

    if (!amountStr) continue;

    const amount = parseFloat(amountStr.replace(/,/g, ''));
    const merchant = merchantRaw.trim();
    const date = resolveBoaDate(txDate, year, dateRange);

    transactions.push({
      date,
      merchant,
      amount,
      isCredit: true,
    });
  }
}

function extractCardLast4(text) {
  // BoA format: "Account# 4078 9000 1455   8712" or "Account # 4078 9000 1455 8712"
  const match = text.match(/Account\s*#\s*(\d{4}\s+\d{4}\s+\d{4}\s+\d{4})/i);
  if (match) {
    const digits = match[1].replace(/\s/g, '');
    return digits.slice(-4);
  }
  return null;
}

function extractDateRange(text) {
  const match = text.match(/(\w+)\s+(\d{1,2})\s*[-–]\s*(\w+)\s+(\d{1,2}),?\s*(\d{4})/);
  if (!match) return null;
  const [, month1, day1, month2, day2, year] = match;
  const m1 = MONTHS[month1];
  const m2 = MONTHS[month2];
  if (!m1 || !m2) return null;
  const d1 = day1.padStart(2, '0');
  const d2 = day2.padStart(2, '0');

  const fromYear = parseInt(m1) > parseInt(m2) ? parseInt(year) - 1 : parseInt(year);
  return {
    from: `${fromYear}-${m1}-${d1}`,
    to: `${year}-${m2}-${d2}`,
  };
}

function resolveBoaDate(mmdd, year, dateRange) {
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
