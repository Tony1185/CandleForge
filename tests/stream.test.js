import { describe, expect, it } from 'vitest';
import {
  assertPublicCandleStreamRequest,
  createPublicCandleStream,
  reconnectDelayMs
} from '@candleforge/market-data/stream.js';

class FakeSocket {
  constructor() {
    /** @type {Map<string, Array<(event: unknown) => void>>} */
    this.listeners = new Map();
    /** @type {string[]} */
    this.sent = [];
  }

  /** @param {string} type @param {(event: unknown) => void} listener */
  addEventListener(type, listener) {
    const listeners = this.listeners.get(type) ?? [];
    listeners.push(listener);
    this.listeners.set(type, listeners);
  }

  /** @param {string} data */
  send(data) {
    this.sent.push(data);
  }

  close() {
    this.emit('close', { code: 1000 });
  }

  /** @param {string} type @param {unknown} event */
  emit(type, event = {}) {
    this.listeners.get(type)?.forEach((listener) => listener(event));
  }
}

const binanceRequest = Object.freeze({
  exchange: 'binance',
  url: 'wss://fstream.binance.com/ws/btcusdt@kline_1h',
  subscribeMessage: null
});

describe('public candle stream boundary', () => {
  it('requires an injected socket factory and creates no default connection', () => {
    expect(() => createPublicCandleStream({})).toThrow('injected socket factory');
  });

  it('rejects private or non-candle stream requests', () => {
    expect(() =>
      assertPublicCandleStreamRequest({
        exchange: 'binance',
        url: 'wss://fstream.binance.com/ws/btcusdt@markPrice',
        subscribeMessage: null
      })
    ).toThrow('rejects Binance');
  });

  it('sends the constrained OKX public candle subscription only after socket open', () => {
    const socket = new FakeSocket();
    const stream = createPublicCandleStream({ createSocket: () => socket });
    const message = JSON.stringify({
      op: 'subscribe',
      args: [{ channel: 'candle1H', instId: 'ETH-USDT-SWAP' }]
    });

    stream.subscribe({
      exchange: 'okx',
      url: 'wss://ws.okx.com:8443/ws/v5/public',
      subscribeMessage: message
    });
    expect(socket.sent).toEqual([]);
    socket.emit('open');
    expect(socket.sent).toEqual([message]);
  });

  it('reports stale and reconnecting states with deterministic backoff', () => {
    /** @type {FakeSocket[]} */
    const sockets = [];
    /** @type {Array<{ callback: () => void, delayMs: number }>} */
    const scheduled = [];
    /** @type {string[]} */
    const states = [];
    const stream = createPublicCandleStream({
      createSocket: () => {
        const socket = new FakeSocket();
        sockets.push(socket);
        return socket;
      },
      schedule: (callback, delayMs) => {
        scheduled.push({ callback, delayMs });
        return scheduled.length;
      },
      cancelSchedule: () => {}
    });

    stream.subscribe(binanceRequest, { onState: (state) => states.push(state) });
    sockets[0].emit('open');
    sockets[0].emit('close', { code: 1006 });

    expect(states).toEqual(['connecting', 'live', 'stale', 'reconnecting']);
    expect(scheduled).toHaveLength(1);
    expect(scheduled[0].delayMs).toBe(1000);
    scheduled[0].callback();
    expect(sockets).toHaveLength(2);
    expect(reconnectDelayMs(1)).toBe(1000);
    expect(reconnectDelayMs(6)).toBe(10000);
  });

  it('can force a reconnect when a stream stops delivering updates without closing', () => {
    /** @type {FakeSocket[]} */
    const sockets = [];
    /** @type {Array<{ callback: () => void, delayMs: number }>} */
    const scheduled = [];
    /** @type {string[]} */
    const states = [];
    const stream = createPublicCandleStream({
      createSocket: () => {
        const socket = new FakeSocket();
        sockets.push(socket);
        return socket;
      },
      schedule: (callback, delayMs) => {
        scheduled.push({ callback, delayMs });
        return scheduled.length;
      },
      cancelSchedule: () => {}
    });

    /** @type {boolean[]} */
    const reconnected = [];
    const subscription = stream.subscribe(binanceRequest, {
      onState: (state, details) => {
        states.push(state);
        if (state === 'live') reconnected.push(details?.reconnected ?? false);
      }
    });
    sockets[0].emit('open');
    subscription.reconnect();
    scheduled[0].callback();
    sockets[1].emit('open');

    expect(states).toEqual(['connecting', 'live', 'stale', 'reconnecting', 'reconnecting', 'live']);
    expect(scheduled[0].delayMs).toBe(1000);
    expect(reconnected).toEqual([false, true]);
  });
});
