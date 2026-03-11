import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'fs';
import path from 'path';
import { processAllFiles, processFile } from '../pipeline.js';

const RAW_DATA = path.join(import.meta.dirname, '../../raw_data');
const TEST_CACHE = path.join(import.meta.dirname, '../../.cache-pipeline-test');

describe('pipeline', () => {
  beforeEach(() => {
    fs.mkdirSync(TEST_CACHE, { recursive: true });
  });

  afterEach(() => {
    fs.rmSync(TEST_CACHE, { recursive: true, force: true });
  });

  it('processes a single Chase PDF and returns transactions', async () => {
    const filePath = path.join(RAW_DATA, '20260302-statements-1184-.pdf');
    const result = await processFile(filePath, TEST_CACHE);
    expect(result.filename).toBe('20260302-statements-1184-.pdf');
    expect(result.cardType).toBe('chase');
    expect(result.cardLast4).toBe('1184');
    expect(result.transactions.length).toBeGreaterThan(5);
    for (const tx of result.transactions) {
      expect(tx.category).toBeDefined();
      expect(tx.sharedFlag).toBeDefined();
    }
  });

  it('uses cache on second call', async () => {
    const filePath = path.join(RAW_DATA, '20260302-statements-1184-.pdf');
    await processFile(filePath, TEST_CACHE);
    const cacheFiles = fs.readdirSync(TEST_CACHE).filter((f) => f.endsWith('.json'));
    expect(cacheFiles.length).toBe(1);

    const result2 = await processFile(filePath, TEST_CACHE);
    expect(result2.transactions.length).toBeGreaterThan(5);
  });

  it('processes all files and deduplicates', async () => {
    const result = await processAllFiles(RAW_DATA, TEST_CACHE);
    expect(result.files.length).toBe(20);
    expect(result.transactions.length).toBeGreaterThan(50);
    const keys = result.transactions.map(
      (t) => `${t.date}|${t.merchant.toLowerCase().trim()}|${t.amount}`
    );
    const unique = new Set(keys);
    expect(keys.length).toBe(unique.size);
  }, 60000);
});
