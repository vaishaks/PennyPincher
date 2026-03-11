import { describe, it, expect } from 'vitest';
import { categorize } from '../categorize.js';

describe('categorize', () => {
  it('categorizes grocery merchants', () => {
    expect(categorize('Whole Foods WES 10524')).toBe('Groceries');
    expect(categorize('TRADER JOE S #157')).toBe('Groceries');
    expect(categorize('MAYURI FOODS')).toBe('Groceries');
  });

  it('categorizes eating out merchants', () => {
    expect(categorize('DD *DOORDASH KEDAIMAKA')).toBe('Eating Out');
    expect(categorize('STARBUCKS EVENINGS SEA')).toBe('Eating Out');
    expect(categorize('BINDAAS INDIAN RESTAURAN')).toBe('Eating Out');
    expect(categorize('TST*CAMP WEST Seattle WA')).toBe('Eating Out');
    expect(categorize('HAPPY LEMON - BELLEVUE')).toBe('Eating Out');
    expect(categorize('QDOBA 1775 SEATTLE WA')).toBe('Eating Out');
  });

  it('categorizes transportation', () => {
    expect(categorize('UBER *TRIP HELP.UBER.COM')).toBe('Transportation');
    expect(categorize('LYFT *2 RIDES 02-05')).toBe('Transportation');
    expect(categorize('SHELL OIL10006256019')).toBe('Transportation');
    expect(categorize('76 - CF UNITED APRO LL')).toBe('Transportation');
    expect(categorize('SDOT PAYBYPHONE PARKING')).toBe('Transportation');
  });

  it('categorizes shopping', () => {
    expect(categorize('Amazon.com*HQ8XA3FE3 Amzn.com/bill')).toBe('Shopping');
    expect(categorize("LEVI'S STORE 602")).toBe('Shopping');
    expect(categorize('Nike US Stores Bellevue')).toBe('Shopping');
    expect(categorize('Seattle Team Shop 8105')).toBe('Shopping');
  });

  it('categorizes entertainment', () => {
    expect(categorize('Netflix 1 8445052993')).toBe('Entertainment');
    expect(categorize('Spotify USA 877-7781161')).toBe('Entertainment');
    expect(categorize('CALM.COM SUBSCRIPTION')).toBe('Entertainment');
    expect(categorize('Kindle Svcs*UR55105S3')).toBe('Entertainment');
    expect(categorize('PELOTON* MEMBERSHIP')).toBe('Entertainment');
    expect(categorize('Audible*8P3IW9VD3')).toBe('Entertainment');
    expect(categorize('Prime Video Channels')).toBe('Entertainment');
  });

  it('categorizes health & wellness', () => {
    expect(categorize('CVS PHARMACY #11646')).toBe('Health & Wellness');
    expect(categorize('WHOOP WHOOP.COM')).toBe('Health & Wellness');
  });

  it('categorizes travel', () => {
    expect(categorize('ALASKA AIR SEATTLE WA')).toBe('Travel');
    expect(categorize('AVIS RENT-A-CAR SALT LAKE')).toBe('Travel');
    expect(categorize('STEVENS PASS F&B')).toBe('Travel');
  });

  it('categorizes home & utilities', () => {
    expect(categorize('SIMPLISAFE 888-957-4675')).toBe('Home & Utilities');
  });

  it('categorizes business & professional', () => {
    expect(categorize('VFS Services USA Inc.')).toBe('Business & Professional');
  });

  it('returns Other for unknown merchants', () => {
    expect(categorize('RANDOM UNKNOWN MERCHANT')).toBe('Other');
  });
});
