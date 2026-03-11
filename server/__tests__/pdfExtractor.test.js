import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { extractText } from '../pdfExtractor.js';

const RAW_DATA = path.join(import.meta.dirname, '../../raw_data');

describe('pdfExtractor', () => {
  it('extracts text from a Chase PDF', async () => {
    const pdfPath = path.join(RAW_DATA, '20260302-statements-1184-.pdf');
    const buffer = fs.readFileSync(pdfPath);
    const text = await extractText(buffer);
    expect(text).toMatch(/ACCOUNT\s+ACTIVITY/);
    expect(text).toContain('PURCHASE');
    expect(text).toContain('1184');
  });

  it('extracts text from a BoA PDF', async () => {
    const pdfPath = path.join(RAW_DATA, 'eStmt_2026-02-15.pdf');
    const buffer = fs.readFileSync(pdfPath);
    const text = await extractText(buffer);
    expect(text).toContain('Purchases and Adjustments');
    expect(text).toContain('8712');
  });

  it('returns empty string for non-PDF buffer', async () => {
    const buffer = Buffer.from('not a pdf');
    const text = await extractText(buffer);
    expect(text).toBe('');
  });
});
