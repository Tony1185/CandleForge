import { describe, expect, it } from 'vitest';
import {
  aggregateCandles,
  utcAggregationBucketStart
} from '@candleforge/market-data/aggregation.js';

/** @typedef {import('@candleforge/market-data/contracts.js').Candle} Candle */

/** @param {number} openTimeUtcMs @param {Partial<Candle>} overrides @returns {Candle} */
function hourlyCandle(openTimeUtcMs, overrides = {}) {
  return {
    exchange: 'okx',
    market: 'usdt_swap',
    normalizedInstrument: 'BTC-USDT-PERP',
    timeframe: '1h',
    dataSourceId: 'okx-public-swap',
    openTimeUtcMs,
    closeTimeUtcMs: openTimeUtcMs + 3_600_000 - 1,
    open: '100',
    high: '110',
    low: '90',
    close: '105',
    volume: '2',
    isComplete: true,
    ...overrides
  };
}

/** @param {number} startUtcMs @param {number} count @returns {Candle[]} */
function hourlyRange(startUtcMs, count) {
  return Array.from({ length: count }, (_, index) => hourlyCandle(startUtcMs + index * 3_600_000));
}

describe('local candle aggregation', () => {
  it('aggregates eight complete UTC-aligned OKX hourly candles', () => {
    const candles = hourlyRange(Date.UTC(2024, 0, 1), 8);
    candles[7] = hourlyCandle(Date.UTC(2024, 0, 1, 7), {
      close: '108',
      high: '120',
      low: '88',
      volume: '3'
    });

    expect(aggregateCandles(candles, '8h')).toEqual([
      expect.objectContaining({
        timeframe: '8h',
        open: '100',
        high: '120',
        low: '88',
        close: '108',
        volume: '17',
        dataSourceId: 'okx-public-swap:aggregate:1h'
      })
    ]);
  });

  it('does not create a candle from a gapped or incomplete source bucket', () => {
    const gapped = hourlyRange(Date.UTC(2024, 0, 1), 8).filter((_, index) => index !== 3);
    expect(aggregateCandles(gapped, '8h')).toEqual([]);
    expect(() =>
      aggregateCandles(
        hourlyRange(Date.UTC(2024, 0, 1), 8).map((candle, index) =>
          index === 7 ? { ...candle, isComplete: false } : candle
        ),
        '8h'
      )
    ).toThrow('incomplete');
  });

  it('uses Monday UTC and the first UTC day for calendar boundaries', () => {
    expect(utcAggregationBucketStart(Date.UTC(2024, 0, 7, 23), '1w')).toBe(Date.UTC(2024, 0, 1));
    expect(utcAggregationBucketStart(Date.UTC(2024, 1, 29, 23), '1M')).toBe(Date.UTC(2024, 1, 1));
  });

  it('rejects exchange mixing during aggregation', () => {
    const mixed = hourlyRange(Date.UTC(2024, 0, 1), 8);
    mixed[3] = { ...mixed[3], exchange: 'binance', market: 'usdt_perpetual' };
    expect(() => aggregateCandles(mixed, '8h')).toThrow('mix source series');
  });
});
