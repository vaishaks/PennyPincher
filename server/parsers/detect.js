import { parseChase } from './chaseParser.js';
import { parseBoa } from './boaParser.js';

export function detectFormat(text) {
  const lower = text.toLowerCase();

  if (lower.includes('chase.com') || lower.includes('ultimate rewards') || lower.includes('prime visa')) {
    return 'chase';
  }

  if (lower.includes('bankofamerica.com') || lower.includes('bank of america')) {
    return 'boa';
  }

  return null;
}

export function parseStatement(text) {
  const format = detectFormat(text);

  if (format === 'chase') return { ...parseChase(text), cardType: 'chase' };
  if (format === 'boa') return { ...parseBoa(text), cardType: 'boa' };

  const chaseResult = parseChase(text);
  const boaResult = parseBoa(text);

  if (chaseResult.transactions.length >= boaResult.transactions.length && chaseResult.transactions.length > 0) {
    return { ...chaseResult, cardType: 'chase' };
  }
  if (boaResult.transactions.length > 0) {
    return { ...boaResult, cardType: 'boa' };
  }

  return { cardLast4: null, cardType: 'unknown', dateRange: null, transactions: [] };
}
