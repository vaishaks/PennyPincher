import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { parseBoa } from '../parsers/boaParser.js';
import { extractText } from '../pdfExtractor.js';

const RAW_DATA = path.join(import.meta.dirname, '../../raw_data');

describe('boaParser', () => {
  it('parses transactions from BoA 8712 statement', async () => {
    const buffer = fs.readFileSync(path.join(RAW_DATA, 'eStmt_2026-02-15.pdf'));
    const text = await extractText(buffer);
    const result = parseBoa(text);

    expect(result.cardLast4).toBe('8712');
    expect(result.transactions.length).toBeGreaterThan(5);

    const bindaas = result.transactions.find(
      (t) => t.merchant.includes('BINDAAS') && Math.abs(t.amount - 76.34) < 0.01
    );
    expect(bindaas).toBeDefined();
    expect(bindaas.date).toContain('01-15');
    expect(bindaas.isCredit).toBe(false);

    const mts = result.transactions.find(
      (t) => t.merchant.includes('MOUNTAIN') && Math.abs(t.amount - 147.76) < 0.01
    );
    expect(mts).toBeDefined();

    const payment = result.transactions.find(
      (t) => t.merchant.includes('ONLINE/MOBILE') || t.merchant.includes('RECURRING')
    );
    expect(payment).toBeDefined();
    expect(payment.isCredit).toBe(true);
  });

  it('extracts date range from BoA header', async () => {
    const buffer = fs.readFileSync(path.join(RAW_DATA, 'eStmt_2026-02-15.pdf'));
    const text = await extractText(buffer);
    const result = parseBoa(text);

    expect(result.dateRange.from).toMatch(/2026-01-1[56]/);
    expect(result.dateRange.to).toMatch(/2026-02-15/);
  });
});
