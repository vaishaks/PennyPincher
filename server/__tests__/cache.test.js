import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'fs';
import path from 'path';
import { hashBuffer, readCache, writeCache } from '../cache.js';

const TEST_CACHE_DIR = path.join(import.meta.dirname, '../../.cache-test');

describe('cache', () => {
  beforeEach(() => {
    fs.mkdirSync(TEST_CACHE_DIR, { recursive: true });
  });

  afterEach(() => {
    fs.rmSync(TEST_CACHE_DIR, { recursive: true, force: true });
  });

  describe('hashBuffer', () => {
    it('returns consistent sha256 hex for same input', () => {
      const buf = Buffer.from('hello world');
      const hash1 = hashBuffer(buf);
      const hash2 = hashBuffer(buf);
      expect(hash1).toBe(hash2);
      expect(hash1).toMatch(/^[a-f0-9]{64}$/);
    });

    it('returns different hash for different input', () => {
      const h1 = hashBuffer(Buffer.from('file1'));
      const h2 = hashBuffer(Buffer.from('file2'));
      expect(h1).not.toBe(h2);
    });
  });

  describe('readCache / writeCache', () => {
    it('returns null for missing cache file', () => {
      const result = readCache('nonexistent', TEST_CACHE_DIR);
      expect(result).toBeNull();
    });

    it('writes and reads back cache data', () => {
      const data = {
        filename: 'test.pdf',
        hash: 'abc123',
        transactions: [{ date: '2026-01-01', amount: 42.00 }],
      };
      writeCache('abc123', data, TEST_CACHE_DIR);
      const result = readCache('abc123', TEST_CACHE_DIR);
      expect(result).toEqual(data);
    });
  });
});
