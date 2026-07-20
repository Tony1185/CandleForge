import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  ApiEnvelopeV1Schema,
  CandleQualityIssueV1Schema,
  CandleV1Schema,
  CandleV2Schema,
  DecimalStringV1Schema,
  JobV1Schema,
  SeriesIdentityV1Schema,
  TimeframeDefinitionV1Schema,
  WebSocketEnvelopeV1Schema,
  WorkspaceRevisionV1Schema
} from '@candleforge/contracts';

/** @param {string} name */
const fixture = (name) =>
  JSON.parse(readFileSync(new URL(`./fixtures/contracts/${name}`, import.meta.url), 'utf8'));

describe('versioned boundary contracts', () => {
  it('rejects an invalid fixture at every named boundary', () => {
    expect(SeriesIdentityV1Schema.safeParse(fixture('invalid-identity.json')).success).toBe(false);
    expect(DecimalStringV1Schema.safeParse(fixture('invalid-decimal.json')).success).toBe(false);
    expect(TimeframeDefinitionV1Schema.safeParse(fixture('invalid-timeframe.json')).success).toBe(
      false
    );
    expect(CandleV1Schema.safeParse(fixture('invalid-candle.json')).success).toBe(false);
    expect(CandleV2Schema.safeParse(fixture('invalid-candle-v2.json')).success).toBe(false);
    expect(CandleQualityIssueV1Schema.safeParse(fixture('invalid-quality.json')).success).toBe(
      false
    );
    expect(WorkspaceRevisionV1Schema.safeParse(fixture('invalid-workspace.json')).success).toBe(
      false
    );
    expect(JobV1Schema.safeParse(fixture('invalid-job.json')).success).toBe(false);
    expect(ApiEnvelopeV1Schema.safeParse(fixture('invalid-api-envelope.json')).success).toBe(false);
    expect(
      WebSocketEnvelopeV1Schema.safeParse(fixture('invalid-stream-envelope.json')).success
    ).toBe(false);
  });

  it('accepts explicit UTC calendar timeframe definitions', () => {
    expect(
      TimeframeDefinitionV1Schema.safeParse({ schemaVersion: 1, id: '1w', kind: 'utc_week' })
        .success
    ).toBe(true);
    expect(
      TimeframeDefinitionV1Schema.safeParse({ schemaVersion: 1, id: '1M', kind: 'utc_month' })
        .success
    ).toBe(true);
  });

  it('allows numeric-prefixed normalized instruments without relaxing source identity', () => {
    expect(
      SeriesIdentityV1Schema.safeParse({
        schemaVersion: 1,
        exchange: 'binance',
        market: 'usdt_perpetual',
        normalizedInstrument: '1000BONK-USDT-PERP',
        timeframe: '1h',
        dataSourceId: 'binance-public-usdm'
      }).success
    ).toBe(true);
  });

  it('keeps success and error API envelopes mutually exclusive', () => {
    expect(
      ApiEnvelopeV1Schema.safeParse({
        version: 1,
        ok: true,
        requestId: 'request-1',
        data: { candles: 2 }
      }).success
    ).toBe(true);
    expect(
      ApiEnvelopeV1Schema.safeParse({
        version: 1,
        ok: false,
        requestId: 'request-1',
        error: { code: 'invalid_request', message: 'Invalid request.' }
      }).success
    ).toBe(true);
  });
});
