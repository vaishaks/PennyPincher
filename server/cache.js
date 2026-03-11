import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

const DEFAULT_CACHE_DIR = path.join(import.meta.dirname, '../.cache');

export function hashBuffer(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

export function readCache(hash, cacheDir = DEFAULT_CACHE_DIR) {
  const filePath = path.join(cacheDir, `${hash}.json`);
  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function writeCache(hash, data, cacheDir = DEFAULT_CACHE_DIR) {
  fs.mkdirSync(cacheDir, { recursive: true });
  const filePath = path.join(cacheDir, `${hash}.json`);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}
