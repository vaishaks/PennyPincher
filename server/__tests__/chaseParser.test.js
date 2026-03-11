import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { parseChase } from '../parsers/chaseParser.js';
import { extractText } from '../pdfExtractor.js';

const RAW_DATA = path.join(import.meta.dirname, '../../raw_data');

describe('chaseParser', () => {
  it('parses transactions from Chase Amazon 1184 statement', async () => {
    const buffer = fs.readFileSync(path.join(RAW_DATA, '20260302-statements-1184-.pdf'));
    const text = await extractText(buffer);
    const result = parseChase(text);

    expect(result.cardLast4).toBe('1184');
    expect(result.transactions.length).toBeGreaterThan(5);

    // Check a known transaction
    const amazon = result.transactions.find(
      (t) => t.date.includes('02-02') && Math.abs(t.amount - 31.36) < 0.01
    );
    expect(amazon).toBeDefined();
    expect(amazon.merchant).toContain('Amazon');
    expect(amazon.isCredit).toBe(false);

    // Check the payment
    const payment = result.transactions.find(
      (t) => t.merchant.includes('AUTOMATIC PAYMENT')
    );
    expect(payment).toBeDefined();
    expect(payment.isCredit).toBe(true);
    expect(payment.amount).toBeCloseTo(1645.01, 2);
  });

  it('parses Chase Sapphire 6965 statement', async () => {
    const buffer = fs.readFileSync(path.join(RAW_DATA, '20260217-statements-6965-.pdf'));
    const text = await extractText(buffer);
    const result = parseChase(text);

    expect(result.cardLast4).toBe('6965');
    expect(result.transactions.length).toBeGreaterThan(30);

    const campWest = result.transactions.find(
      (t) => t.merchant.includes('CAMP WEST') && Math.abs(t.amount - 270.00) < 0.01
    );
    expect(campWest).toBeDefined();
  });

  it('extracts date range from Opening/Closing Date', async () => {
    const buffer = fs.readFileSync(path.join(RAW_DATA, '20260302-statements-1184-.pdf'));
    const text = await extractText(buffer);
    const result = parseChase(text);

    expect(result.dateRange.from).toBe('2026-02-03');
    expect(result.dateRange.to).toBe('2026-03-02');
  });
});
