import fs from 'fs';
import path from 'path';
import { hashBuffer, readCache, writeCache } from './cache.js';
import { extractText } from './pdfExtractor.js';
import { parseStatement } from './parsers/detect.js';
import { categorize } from './categorize.js';
import { detectShared } from './sharedDetector.js';

const DEFAULT_CACHE_DIR = path.join(import.meta.dirname, '../.cache');

export async function processFile(filePath, cacheDir = DEFAULT_CACHE_DIR) {
  const filename = path.basename(filePath);
  const buffer = fs.readFileSync(filePath);
  const hash = hashBuffer(buffer);

  const cached = readCache(hash, cacheDir);
  if (cached) return cached;

  const text = await extractText(buffer);
  const parsed = parseStatement(text);

  const transactions = parsed.transactions.map((tx) => {
    const category = categorize(tx.merchant);
    const sharedFlag = detectShared({ merchant: tx.merchant, amount: tx.amount, category });
    return { ...tx, category, sharedFlag };
  });

  const result = {
    filename,
    hash,
    parsedAt: new Date().toISOString(),
    cardType: parsed.cardType,
    cardLast4: parsed.cardLast4,
    dateRange: parsed.dateRange,
    transactions,
  };

  writeCache(hash, result, cacheDir);
  return result;
}

export async function processAllFiles(rawDataDir, cacheDir = DEFAULT_CACHE_DIR) {
  const pdfFiles = fs.readdirSync(rawDataDir)
    .filter((f) => f.toLowerCase().endsWith('.pdf'))
    .map((f) => path.join(rawDataDir, f));

  const files = [];
  let allTransactions = [];

  for (const filePath of pdfFiles) {
    const result = await processFile(filePath, cacheDir);
    files.push({
      filename: result.filename,
      cardType: result.cardType,
      cardLast4: result.cardLast4,
      dateRange: result.dateRange,
      transactionCount: result.transactions.length,
    });
    allTransactions = allTransactions.concat(
      result.transactions.map((tx) => ({
        ...tx,
        source: result.filename,
        cardLast4: result.cardLast4,
      }))
    );
  }

  // Deduplicate by (date + normalized merchant + amount)
  const seen = new Set();
  const deduped = [];
  for (const tx of allTransactions) {
    const key = `${tx.date}|${tx.merchant.toLowerCase().trim()}|${tx.amount}`;
    if (!seen.has(key)) {
      seen.add(key);
      deduped.push(tx);
    }
  }

  deduped.sort((a, b) => b.date.localeCompare(a.date));

  return { files, transactions: deduped };
}
