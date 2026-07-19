import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  CandleQualityIssueV1Schema,
  CandleV1Schema,
  candleV1ToCurrentCandle,
  currentCandleToCandleV1,
  currentIssuesToQualityV1
} from '@candleforge/contracts';
import { parseBinanceKline, parseOkxCandle } from '@candleforge/market-data/adapters.js';
import { aggregateCandles } from '@candleforge/market-data/aggregation.js';
import { assertCandle } from '@candleforge/market-data/contracts.js';
import { normalizeCandleBatch } from '@candleforge/market-data/quality.js';

/** @param {string} name */
const fixture = (name) =>
  JSON.parse(readFileSync(new URL(`../fixtures/${name}`, import.meta.url), 'utf8'));

const currentCandle = fixture('contracts/current-candle.json');

describe('market-data contract compatibility', () => {
  it('round-trips the current flat candle shape exactly', () => {
    const contract = currentCandleToCandleV1(currentCandle);

    expect(CandleV1Schema.safeParse(contract).success).toBe(true);
    expect(candleV1ToCurrentCandle(contract)).toEqual(currentCandle);
  });

  it('validates the existing market-data facade through the shared contract', () => {
    expect(() => assertCandle({ ...currentCandle, volume: '1e3' })).toThrow();
  });

  it('projects frozen Binance and OKX provider candles through the V1 contract', () => {
    const binance = parseBinanceKline(fixture('binance-kline.json'), {
      normalizedInstrument: 'BTC-USDT-PERP',
      timeframe: '1h',
      isComplete: true
    });
    const okx = parseOkxCandle(fixture('okx-candle.json'), {
      normalizedInstrument: 'ETH-USDT-PERP',
      timeframe: '1h'
    });

    for (const candle of [binance, okx]) {
      expect(candleV1ToCurrentCandle(currentCandleToCandleV1(candle))).toEqual(candle);
    }
  });

  it('keeps native and locally aggregated series identities distinct', () => {
    /** @type {import('@candleforge/market-data/contracts.js').Candle[]} */
    const source = Array.from({ length: 8 }, (_, index) => ({
      exchange: 'okx',
      market: 'usdt_swap',
      normalizedInstrument: 'BTC-USDT-PERP',
      timeframe: '1h',
      dataSourceId: 'okx-public-swap',
      openTimeUtcMs: Date.UTC(2024, 0, 1, index),
      closeTimeUtcMs: Date.UTC(2024, 0, 1, index + 1) - 1,
      open: '100',
      high: '110',
      low: '90',
      close: '105',
      volume: '2',
      isComplete: true
    }));
    const [aggregate] = aggregateCandles(source, '8h');

    expect(currentCandleToCandleV1(source[0]).series).not.toEqual(
      currentCandleToCandleV1(aggregate).series
    );
  });

  it('preserves current quality issue types and evidence through V1 contracts', () => {
    const result = normalizeCandleBatch([
      currentCandle,
      currentCandle,
      {
        ...currentCandle,
        openTimeUtcMs: currentCandle.openTimeUtcMs + 2 * 3_600_000,
        closeTimeUtcMs: currentCandle.closeTimeUtcMs + 2 * 3_600_000
      }
    ]);
    const issues = currentIssuesToQualityV1(result.issues);

    expect(issues.map((issue) => issue.type)).toEqual(['duplicate', 'gap']);
    expect(issues.every((issue) => CandleQualityIssueV1Schema.safeParse(issue).success)).toBe(true);
  });
});
