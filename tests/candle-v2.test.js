import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  CandleV2Schema,
  candleV1ToCandleV2,
  candleV2ToCandleV1,
  candleV2ToCurrentCandle,
  createSeriesIdentityV2Key,
  currentCandleToCandleV1,
  currentCandleToCandleV2
} from '@candleforge/contracts';

/** @param {string} name */
const fixture = (name) =>
  JSON.parse(readFileSync(new URL(`./fixtures/contracts/${name}`, import.meta.url), 'utf8'));

const currentCandle = fixture('current-candle.json');
const migrationMetadata = { receivedAtUtcMs: 1_704_070_800_000 };

describe('CandleV2 migration', () => {
  it('migrates the current Binance fixture to a stable native identity and round-trips it', () => {
    const v2 = currentCandleToCandleV2(currentCandle, migrationMetadata);

    expect(v2.series).toMatchObject({
      instrumentId: 'binance:usdt_perpetual:BTCUSDT',
      dataSourceVersion: '1.0.0'
    });
    expect(v2.baseVolume).toBe('12.5');
    expect(v2.contractVolume).toBeUndefined();
    expect(v2.isFinal).toBe(true);
    expect(v2.revision).toBe(1);
    expect(candleV2ToCurrentCandle(v2)).toEqual(currentCandle);
  });

  it('keeps Binance base volume and OKX contract volume distinct in V2', () => {
    const binance = currentCandleToCandleV2(currentCandle, migrationMetadata);
    const okxV1 = currentCandleToCandleV1({
      ...currentCandle,
      exchange: 'okx',
      market: 'usdt_swap',
      normalizedInstrument: '1000BONK-USDT-PERP',
      dataSourceId: 'okx-public-swap'
    });
    const okx = candleV1ToCandleV2(okxV1, migrationMetadata);

    expect(okx.series.instrumentId).toBe('okx:usdt_swap:1000BONK-USDT-SWAP');
    expect(okx.contractVolume).toBe('12.5');
    expect(okx.baseVolume).toBeUndefined();
    expect(candleV2ToCandleV1(okx).series.normalizedInstrument).toBe('1000BONK-USDT-PERP');
    expect(createSeriesIdentityV2Key(binance.series)).not.toBe(
      createSeriesIdentityV2Key(okx.series)
    );
  });

  it('keeps source-version changes and aggregate derivations in distinct series keys', () => {
    const v2 = currentCandleToCandleV2(currentCandle, migrationMetadata);
    const aggregateV1 = currentCandleToCandleV1({
      ...currentCandle,
      exchange: 'okx',
      market: 'usdt_swap',
      dataSourceId: 'okx-public-swap:aggregate:1h'
    });
    const aggregate = candleV1ToCandleV2(aggregateV1, migrationMetadata);

    expect(aggregate.series.derivation).toEqual({
      kind: 'aggregate',
      sourceTimeframe: '1h',
      boundaryPolicyVersion: '1.0.0'
    });
    expect(createSeriesIdentityV2Key(v2.series)).not.toBe(
      createSeriesIdentityV2Key({ ...v2.series, dataSourceVersion: '1.0.1' })
    );
    expect(createSeriesIdentityV2Key(v2.series)).not.toBe(
      createSeriesIdentityV2Key(aggregate.series)
    );
  });

  it('rejects incomplete migration metadata, invalid V2 payloads, and unknown legacy sources', () => {
    expect(() => currentCandleToCandleV2(currentCandle)).toThrow('migration metadata');
    expect(CandleV2Schema.safeParse(fixture('invalid-candle-v2.json')).success).toBe(false);
    expect(() =>
      currentCandleToCandleV2(
        { ...currentCandle, dataSourceId: 'unreviewed-source' },
        migrationMetadata
      )
    ).toThrow('source-version migration');
  });
});
