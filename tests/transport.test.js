import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  createJsonFetchExecutor,
  createReadOnlyTransport,
  MarketDataTransportError,
  retryDelayMs
} from '@candleforge/market-data/transport.js';

/** @param {string} name */
const fixture = (name) =>
  JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8'));

const publicRequest = Object.freeze({ url: 'https://fapi.binance.com/fapi/v1/klines' });

describe('read-only public market-data transport', () => {
  it('requires an injected executor and makes no default network request', () => {
    expect(() => createReadOnlyTransport({})).toThrow('injected executor');
  });

  it('rejects non-GET methods and credential headers before execution', async () => {
    const transport = createReadOnlyTransport({
      execute: async () => fixture('transport-success.json')
    });

    await expect(transport.request({ ...publicRequest, method: 'POST' })).rejects.toThrow(
      'rejects POST'
    );
    await expect(
      transport.request({ ...publicRequest, headers: { Authorization: 'secret' } })
    ).rejects.toThrow('credential header');
  });

  it('rejects unapproved paths before execution', async () => {
    const transport = createReadOnlyTransport({
      execute: async () => fixture('transport-success.json')
    });

    await expect(
      transport.request({ url: 'https://fapi.binance.com/fapi/v2/account' })
    ).rejects.toThrow('rejects destination');
  });

  it('permits only the approved public instrument metadata paths', async () => {
    const transport = createReadOnlyTransport({
      execute: async () => fixture('transport-success.json')
    });

    await expect(
      transport.request({ url: 'https://fapi.binance.com/fapi/v1/exchangeInfo' })
    ).resolves.toMatchObject({ status: 200 });
    await expect(
      transport.request({ url: 'https://www.okx.com/api/v5/public/instruments?instType=SWAP' })
    ).resolves.toMatchObject({ status: 200 });
  });

  it('passes the injected executor a cancellable GET request', async () => {
    let receivedMethod = null;
    let receivedSignal = null;
    const transport = createReadOnlyTransport({
      execute: async (request) => {
        receivedMethod = request.method;
        receivedSignal = request.signal;
        return fixture('transport-success.json');
      }
    });

    await expect(transport.request(publicRequest)).resolves.toMatchObject({ status: 200 });
    expect(receivedMethod).toBe('GET');
    expect(receivedSignal).toBeInstanceOf(AbortSignal);
  });

  it('aborts a timed-out request', async () => {
    const transport = createReadOnlyTransport({
      execute: (request) =>
        new Promise((_, reject) =>
          request.signal.addEventListener('abort', () => reject(request.signal.reason))
        )
    });

    await expect(transport.request({ ...publicRequest, timeoutMs: 1 })).rejects.toMatchObject({
      name: 'AbortError'
    });
  });

  it('retries rate-limited responses using retry-after metadata', async () => {
    /** @type {number[]} */
    const sleeps = [];
    const responses = [fixture('transport-rate-limit.json'), fixture('transport-success.json')];
    const transport = createReadOnlyTransport({
      execute: async () => {
        const response = responses.shift();
        if (!response) throw new Error('Fixture response was exhausted.');
        return response;
      },
      sleep: async (delayMs) => {
        sleeps.push(delayMs);
      }
    });

    await expect(transport.requestWithRetry(publicRequest)).resolves.toMatchObject({ status: 200 });
    expect(sleeps).toEqual([2000]);
  });

  it('uses capped exponential retry delays when the provider gives no retry-after value', () => {
    const error = new MarketDataTransportError('Server unavailable.', { retryable: true });
    expect(retryDelayMs(error, 1)).toBe(500);
    expect(retryDelayMs(error, 6)).toBe(10_000);
  });

  it('creates an opt-in fetch executor without credentials or redirect following', async () => {
    /** @type {RequestInit | undefined} */
    let options;
    const executor = createJsonFetchExecutor(async (_, init) => {
      options = init;
      return new Response(JSON.stringify([[1]]), { status: 200 });
    });

    await executor({ ...publicRequest, method: 'GET', signal: new AbortController().signal });
    expect(options).toMatchObject({
      method: 'GET',
      credentials: 'omit',
      redirect: 'error',
      referrerPolicy: 'no-referrer',
      cache: 'no-store'
    });
  });

  it('applies approved request checks when the fetch executor is invoked directly', async () => {
    let calls = 0;
    const executor = createJsonFetchExecutor(async () => {
      calls += 1;
      return new Response('{}', { status: 200 });
    });

    await expect(
      executor({
        url: 'https://www.okx.com/api/v5/account/balance',
        method: 'GET',
        signal: new AbortController().signal
      })
    ).rejects.toThrow('rejects destination');
    expect(calls).toBe(0);
  });
});
