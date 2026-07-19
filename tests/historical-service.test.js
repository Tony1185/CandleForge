import { describe, expect, it } from 'vitest';
import {
  createHistoricalRequest,
  isCurrentHistoricalResponse,
  nextHistoricalCursor,
  previousHistoricalCursor,
  reconcileCandleUpdates
} from '@candleforge/market-data/historical.js';
import { normalizeCandleBatch } from '@candleforge/market-data/quality.js';

const first = Object.freeze({
  exchange: 'binance',
  market: 'usdt_perpetual',
  normalizedInstrument: 'BTC-USDT-PERP',
  timeframe: '1h',
  dataSourceId: 'binance-public-usdm',
  openTimeUtcMs: 1_704_067_200_000,
  closeTimeUtcMs: 1_704_070_799_999,
  open: '42000',
  high: '42100',
  low: '41900',
  close: '42050',
  volume: '12',
  isComplete: true
});

const second = Object.freeze({
  ...first,
  openTimeUtcMs: first.openTimeUtcMs + 3_600_000,
  closeTimeUtcMs: first.closeTimeUtcMs + 3_600_000
});

describe('historical candle service', () => {
  it('rejects stale selection responses', () => {
    const active = createHistoricalRequest(first, 2);
    expect(isCurrentHistoricalResponse(active, createHistoricalRequest(first, 1))).toBe(false);
    expect(isCurrentHistoricalResponse(active, createHistoricalRequest(first, 2))).toBe(true);
  });

  it('returns a deterministic next cursor', () => {
    expect(nextHistoricalCursor('binance', [first, second])).toEqual({
      exchange: 'binance',
      lastOpenTimeUtcMs: second.openTimeUtcMs,
      nextOpenTimeUtcMs: second.closeTimeUtcMs + 1
    });
  });

  it('returns an exclusive cursor for loading earlier candles', () => {
    expect(previousHistoricalCursor('binance', [second, first])).toEqual({
      exchange: 'binance',
      beforeOpenTimeUtcMs: first.openTimeUtcMs - 1
    });
    expect(previousHistoricalCursor('okx', [])).toBeNull();
  });

  it('reports arrival order inversions before sorting a batch', () => {
    const result = normalizeCandleBatch([second, first]);
    expect(result.issues.map((issue) => issue.type)).toContain('out_of_order');
    expect(result.candles.map((candle) => candle.openTimeUtcMs)).toEqual([
      first.openTimeUtcMs,
      second.openTimeUtcMs
    ]);
  });

  it('does not silently overwrite conflicting complete candles', () => {
    const result = reconcileCandleUpdates([first], [{ ...first, close: '42075' }]);
    expect(result.candles[0].close).toBe('42050');
    expect(result.issues).toEqual([
      { type: 'provider_disagreement', openTimeUtcMs: first.openTimeUtcMs }
    ]);
  });

  it('rejects cross-exchange update reconciliation', () => {
    expect(() =>
      reconcileCandleUpdates(
        [first],
        [
          {
            ...first,
            exchange: 'okx',
            market: 'usdt_swap',
            dataSourceId: 'okx-public-swap'
          }
        ]
      )
    ).toThrow('same source identity');
  });
});
