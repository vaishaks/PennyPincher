import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { detectFormat, parseStatement } from '../parsers/detect.js';
import { extractText } from '../pdfExtractor.js';

const RAW_DATA = path.join(import.meta.dirname, '../../raw_data');

describe('detectFormat', () => {
  it('detects Chase format from Amazon card text', async () => {
    const buffer = fs.readFileSync(path.join(RAW_DATA, '20260302-statements-1184-.pdf'));
    const text = await extractText(buffer);
    expect(detectFormat(text)).toBe('chase');
  });

  it('detects BoA format from BoA card text', async () => {
    const buffer = fs.readFileSync(path.join(RAW_DATA, 'eStmt_2026-02-15.pdf'));
    const text = await extractText(buffer);
    expect(detectFormat(text)).toBe('boa');
  });

  it('returns null for unrecognized text', () => {
    expect(detectFormat('random text with no card info')).toBeNull();
  });
});

describe('parseStatement', () => {
  it('auto-detects and parses a Chase statement', async () => {
    const buffer = fs.readFileSync(path.join(RAW_DATA, '20260302-statements-1184-.pdf'));
    const text = await extractText(buffer);
    const result = parseStatement(text);
    expect(result.cardLast4).toBe('1184');
    expect(result.transactions.length).toBeGreaterThan(0);
  });
});
