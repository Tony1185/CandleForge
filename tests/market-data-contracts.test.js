import { describe, expect, it } from 'vitest';
import { createSeriesKey } from '@candleforge/market-data/contracts.js';
import {
  canUseForHistoricalBacktest,
  normalizeCandleBatch
} from '@candleforge/market-data/quality.js';
import {
  describeTimeframeProvenance,
  getTimeframeCapability,
  utcBucketStart
} from '@candleforge/market-data/timeframes.js';

const baseCandle = Object.freeze({
  exchange: 'binance',
  market: 'usdt_perpetual',
  normalizedInstrument: 'BTC-USDT-PERP',
  timeframe: '1h',
  dataSourceId: 'binance-public-usdm',
  openTimeUtcMs: 1_704_067_200_000,
  closeTimeUtcMs: 1_704_070_799_999,
  open: '42000.0',
  high: '42100.0',
  low: '41900.0',
  close: '42050.0',
  volume: '12.5',
  isComplete: true
});

describe('market-data contracts', () => {
  it('keeps Binance and OKX in distinct series keys', () => {
    const binanceKey = createSeriesKey(baseCandle);
    const okxKey = createSeriesKey({
      ...baseCandle,
      exchange: 'okx',
      market: 'usdt_swap',
      dataSourceId: 'okx-public-swap'
    });

    expect(binanceKey).not.toBe(okxKey);
  });

  it('classifies the approved interval matrix', () => {
    expect(getTimeframeCapability('binance', '8h').classification).toBe('native');
    expect(getTimeframeCapability('okx', '8h')).toMatchObject({
      classification: 'locally_aggregated',
      aggregationSource: '1h'
    });
    expect(getTimeframeCapability('okx', '7h').classification).toBe('unsupported');
  });

  it('describes native and locally aggregated timeframe provenance', () => {
    expect(describeTimeframeProvenance('binance', '8h')).toBe('Native 8h public candles');
    expect(describeTimeframeProvenance('okx', '8h')).toBe(
      'Locally aggregated 8h from complete 1h public candles'
    );
  });

  it('uses UTC boundaries for aggregated and monthly buckets', () => {
    expect(utcBucketStart(Date.UTC(2024, 0, 1, 9, 30), '8h')).toBe(Date.UTC(2024, 0, 1, 8));
    expect(utcBucketStart(Date.UTC(2024, 5, 18, 12), '1M')).toBe(Date.UTC(2024, 5, 1));
  });

  it('deduplicates source-identical candles and reports gaps', () => {
    const nextCandle = {
      ...baseCandle,
      openTimeUtcMs: baseCandle.openTimeUtcMs + 2 * 3_600_000,
      closeTimeUtcMs: baseCandle.closeTimeUtcMs + 2 * 3_600_000
    };
    const result = normalizeCandleBatch([nextCandle, baseCandle, baseCandle]);

    expect(result.candles).toHaveLength(2);
    expect(result.issues.map((issue) => issue.type)).toEqual(['out_of_order', 'duplicate', 'gap']);
  });

  it('reports invalid OHLCV values and UTC-misaligned candle opens', () => {
    const result = normalizeCandleBatch([
      {
        ...baseCandle,
        high: '41900.0',
        openTimeUtcMs: baseCandle.openTimeUtcMs + 3_600_001,
        closeTimeUtcMs: baseCandle.closeTimeUtcMs + 3_600_001
      }
    ]);

    expect(result.issues).toEqual([
      {
        type: 'invalid_ohlcv',
        openTimeUtcMs: baseCandle.openTimeUtcMs + 3_600_001,
        reason: 'range_violation'
      },
      {
        type: 'timestamp_misaligned',
        openTimeUtcMs: baseCandle.openTimeUtcMs + 3_600_001,
        timeframe: '1h'
      }
    ]);
  });

  it('rejects incomplete candles from historical backtests', () => {
    expect(canUseForHistoricalBacktest(baseCandle)).toBe(true);
    expect(canUseForHistoricalBacktest({ ...baseCandle, isComplete: false })).toBe(false);
  });
});
