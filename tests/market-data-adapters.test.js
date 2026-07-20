import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  buildHistoricalCandleRequest,
  buildPublicCandleStreamRequest,
  buildPublicInstrumentRequest,
  loadPublicInstruments,
  loadHistoricalCandles,
  normalizeProviderError,
  parseBinanceInstrument,
  parseBinanceKline,
  parsePublicCandleStreamMessage,
  parseOkxCandle,
  parseOkxInstrument
} from '@candleforge/market-data/adapters.js';
import { createReadOnlyTransport } from '@candleforge/market-data/transport.js';

/** @param {string} name */
const fixture = (name) =>
  JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8'));

describe('public market-data adapter contracts', () => {
  it('normalizes Binance perpetual metadata', () => {
    expect(parseBinanceInstrument(fixture('binance-instrument.json'))).toMatchObject({
      exchange: 'binance',
      market: 'usdt_perpetual',
      normalizedId: 'BTC-USDT-PERP',
      tickSize: '0.10',
      quantityStep: '0.001',
      minimumQuantity: '0.001',
      active: true
    });
  });

  it('normalizes OKX swap metadata', () => {
    expect(parseOkxInstrument(fixture('okx-instrument.json'))).toMatchObject({
      exchange: 'okx',
      market: 'usdt_swap',
      normalizedId: 'ETH-USDT-PERP',
      contractValue: '0.1',
      pricePrecision: 2,
      quantityPrecision: 2,
      active: true
    });
  });

  it('builds public historical request URLs without credentials', () => {
    const binance = buildHistoricalCandleRequest('binance', {
      normalizedInstrument: 'BTC-USDT-PERP',
      timeframe: '1h',
      startTimeUtcMs: 1_704_067_200_000,
      limit: 100
    });
    const okx = buildHistoricalCandleRequest('okx', {
      normalizedInstrument: 'ETH-USDT-PERP',
      timeframe: '4h',
      limit: 100
    });

    expect(binance.url).toContain('symbol=BTCUSDT');
    expect(binance.url).toContain('interval=1h');
    expect(okx.url).toContain('instId=ETH-USDT-SWAP');
    expect(okx.url).toContain('bar=4H');
    expect(
      buildHistoricalCandleRequest('binance', {
        normalizedInstrument: '1000BONK-USDT-PERP',
        timeframe: '1h'
      }).url
    ).toContain('symbol=1000BONKUSDT');
    expect(
      buildHistoricalCandleRequest('binance', {
        normalizedInstrument: 'BTC-USDT-PERP',
        timeframe: '1h',
        beforeOpenTimeUtcMs: 1_704_067_199_999
      }).url
    ).toContain('endTime=1704067199999');
    expect(
      buildHistoricalCandleRequest('okx', {
        normalizedInstrument: 'ETH-USDT-PERP',
        timeframe: '1h',
        beforeOpenTimeUtcMs: 1_704_067_199_999
      }).url
    ).toContain('after=1704067199999');
    expect(() =>
      buildHistoricalCandleRequest('okx', {
        normalizedInstrument: 'BTC-USDT-PERP',
        timeframe: '8h'
      })
    ).toThrow('not native');
  });

  it('builds source-specific public instrument metadata requests', () => {
    expect(buildPublicInstrumentRequest('binance').url).toBe(
      'https://fapi.binance.com/fapi/v1/exchangeInfo'
    );
    expect(buildPublicInstrumentRequest('okx').url).toBe(
      'https://www.okx.com/api/v5/public/instruments?instType=SWAP'
    );
  });

  it('builds public candle stream subscriptions and parses source-scoped updates', () => {
    expect(
      buildPublicCandleStreamRequest('binance', {
        normalizedInstrument: 'BTC-USDT-PERP',
        timeframe: '1h'
      })
    ).toMatchObject({
      sourceTimeframe: '1h',
      url: 'wss://fstream.binance.com/ws/btcusdt@kline_1h',
      subscribeMessage: null
    });
    expect(
      buildPublicCandleStreamRequest('okx', {
        normalizedInstrument: 'ETH-USDT-PERP',
        timeframe: '8h'
      })
    ).toMatchObject({
      sourceTimeframe: '1h',
      subscribeMessage: expect.stringContaining('candle1H')
    });
    expect(
      parsePublicCandleStreamMessage(
        'binance',
        JSON.stringify({
          e: 'kline',
          k: {
            t: 1704067200000,
            T: 1704070799999,
            o: '42000',
            h: '42100',
            l: '41900',
            c: '42050',
            v: '12.5',
            x: true
          }
        }),
        { normalizedInstrument: 'BTC-USDT-PERP', timeframe: '1h' }
      )
    ).toEqual([expect.objectContaining({ isComplete: true, dataSourceId: 'binance-public-usdm' })]);
  });

  it('parses recorded public candle fixtures with explicit completion state', () => {
    const binance = parseBinanceKline(fixture('binance-kline.json'), {
      normalizedInstrument: 'BTC-USDT-PERP',
      timeframe: '1h',
      isComplete: true
    });
    const okx = parseOkxCandle(fixture('okx-candle.json'), {
      normalizedInstrument: 'ETH-USDT-PERP',
      timeframe: '1h'
    });

    expect(binance.exchange).toBe('binance');
    expect(binance.isComplete).toBe(true);
    expect(okx.exchange).toBe('okx');
    expect(okx.isComplete).toBe(true);
  });

  it('normalizes provider rate-limit metadata', () => {
    expect(
      normalizeProviderError('binance', {
        status: 429,
        msg: 'Too many requests',
        headers: { 'retry-after': '2' }
      })
    ).toEqual({
      exchange: 'binance',
      providerCode: null,
      message: 'Too many requests',
      retryable: true,
      rateLimited: true,
      retryAfterMs: 2000
    });
  });

  it('loads active and inactive public instruments for verification before candle requests', async () => {
    const inactive = {
      ...fixture('binance-instrument.json'),
      symbol: 'ETHUSDT',
      baseAsset: 'ETH',
      status: 'BREAK'
    };
    const transport = createReadOnlyTransport({
      execute: async () => ({
        status: 200,
        body: { symbols: [inactive, fixture('binance-instrument.json')] }
      })
    });

    const result = await loadPublicInstruments(transport, 'binance');

    expect(result.providerRequest.url).toContain('/fapi/v1/exchangeInfo');
    expect(result.instruments).toEqual([
      expect.objectContaining({ normalizedId: 'BTC-USDT-PERP', active: true }),
      expect.objectContaining({ normalizedId: 'ETH-USDT-PERP', active: false })
    ]);
  });

  it('loads Binance candles through the injected read-only transport', async () => {
    let requestedUrl = '';
    const transport = createReadOnlyTransport({
      execute: async ({ url }) => {
        requestedUrl = url;
        return { status: 200, body: [fixture('binance-kline.json')] };
      }
    });

    const result = await loadHistoricalCandles(transport, 'binance', {
      normalizedInstrument: 'BTC-USDT-PERP',
      timeframe: '1h',
      limit: 1,
      nowUtcMs: 1_704_071_000_000
    });

    expect(requestedUrl).toContain('fapi.binance.com/fapi/v1/klines');
    expect(result.candles).toEqual([expect.objectContaining({ isComplete: true })]);
    expect(result.issues).toEqual([]);
    expect(result.cursor).toMatchObject({
      exchange: 'binance',
      lastOpenTimeUtcMs: 1_704_067_200_000
    });
    expect(result.previousCursor).toEqual({
      exchange: 'binance',
      beforeOpenTimeUtcMs: 1_704_067_199_999
    });
    expect(result.sourceCandles).toEqual(result.candles);
  });

  it('normalizes OKX reverse-chronological candle pages before returning them', async () => {
    const later = [
      '1704070800000',
      '2305.0',
      '2315.0',
      '2295.0',
      '2310.0',
      '9.2',
      '20000',
      '20000',
      '1'
    ];
    const transport = createReadOnlyTransport({
      execute: async () => ({
        status: 200,
        body: { code: '0', msg: '', data: [later, fixture('okx-candle.json')] }
      })
    });

    const result = await loadHistoricalCandles(transport, 'okx', {
      normalizedInstrument: 'ETH-USDT-PERP',
      timeframe: '1h'
    });

    expect(result.candles.map((candle) => candle.openTimeUtcMs)).toEqual([
      1_704_067_200_000, 1_704_070_800_000
    ]);
    expect(result.issues).toEqual([]);
  });
});
