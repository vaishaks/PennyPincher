import { describe, it, expect } from 'vitest';
import { detectShared } from '../sharedDetector.js';

describe('detectShared', () => {
  it('flags hotel as strong shared', () => {
    const result = detectShared({ merchant: 'FAIRMONT OLYMPIC HOTEL', amount: 221.65, category: 'Travel' });
    expect(result.isShared).toBe(true);
    expect(result.confidence).toBe('strong');
    expect(result.mySharePercent).toBe(50);
  });

  it('flags expensive dining as strong shared', () => {
    const result = detectShared({ merchant: 'BINDAAS INDIAN RESTAURAN', amount: 76.34, category: 'Eating Out' });
    expect(result.isShared).toBe(true);
    expect(result.confidence).toBe('strong');
  });

  it('flags moderate dining as moderate shared', () => {
    const result = detectShared({ merchant: 'QDOBA 1775', amount: 45.00, category: 'Eating Out' });
    expect(result.isShared).toBe(true);
    expect(result.confidence).toBe('moderate');
  });

  it('flags travel over $80 as strong', () => {
    const result = detectShared({ merchant: 'ALASKA AIR', amount: 150.00, category: 'Travel' });
    expect(result.isShared).toBe(true);
    expect(result.confidence).toBe('strong');
  });

  it('flags round numbers over $200', () => {
    const result = detectShared({ merchant: 'TST*CAMP WEST', amount: 270.00, category: 'Eating Out' });
    expect(result.isShared).toBe(true);
    expect(result.confidence).toBe('strong');
  });

  it('does not flag small personal purchases', () => {
    const result = detectShared({ merchant: 'STARBUCKS', amount: 7.61, category: 'Eating Out' });
    expect(result.isShared).toBe(false);
  });

  it('does not flag shopping', () => {
    const result = detectShared({ merchant: 'Amazon.com', amount: 31.36, category: 'Shopping' });
    expect(result.isShared).toBe(false);
  });

  it('flags rental car as strong', () => {
    const result = detectShared({ merchant: 'AVIS RENT-A-CAR', amount: 235.57, category: 'Travel' });
    expect(result.isShared).toBe(true);
    expect(result.confidence).toBe('strong');
  });
});
