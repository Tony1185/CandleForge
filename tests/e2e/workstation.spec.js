import { expect, test } from '@playwright/test';

const binanceInstrument = {
  symbol: 'BTCUSDT',
  baseAsset: 'BTC',
  quoteAsset: 'USDT',
  marginAsset: 'USDT',
  contractType: 'PERPETUAL',
  pricePrecision: 2,
  quantityPrecision: 3,
  filters: [
    { filterType: 'PRICE_FILTER', tickSize: '0.10' },
    { filterType: 'LOT_SIZE', stepSize: '0.001', minQty: '0.001' }
  ],
  status: 'TRADING'
};

/** @param {import('@playwright/test').Page} page */
async function routeBinanceCatalog(page) {
  let requests = 0;
  await page.route('https://fapi.binance.com/fapi/v1/exchangeInfo', async (route) => {
    requests += 1;
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ symbols: [binanceInstrument] })
    });
  });
  return () => requests;
}

test('does not request data until the user verifies and loads a public market', async ({
  page
}) => {
  let candleRequests = 0;
  const catalogRequests = await routeBinanceCatalog(page);
  await page.route('https://fapi.binance.com/fapi/v1/klines?**', async (route) => {
    candleRequests += 1;
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify([
        [1704067200000, '42000', '42100', '41900', '42050', '12.5', 1704070799999],
        [1704070800000, '42050', '42200', '42000', '42120', '13.2', 1704074399999]
      ])
    });
  });

  await page.goto('/');

  await expect(page.getByText('No historical candles loaded')).toBeVisible();
  await expect(page.locator('#chart-a11y-summary')).toHaveText('No historical candles are loaded.');
  await expect(
    page.getByText(
      'No request sent. Choose Verify and load to verify the selected source and load history.'
    )
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Verify and load' })).toBeEnabled();
  expect(catalogRequests()).toBe(0);
  expect(candleRequests).toBe(0);

  await page.getByRole('button', { name: 'Verify and load' }).click();

  await expect(page.getByText('Historical page loaded')).toBeVisible();
  await expect(page.getByText('GET /fapi/v1/klines')).toBeVisible();
  await expect(page.locator('.candle')).toHaveCount(2);
  await expect(page.locator('.volume-bar')).toHaveCount(2);
  await expect(page.locator('.volume-divider')).toHaveCount(1);
  await expect(page.locator('#quality-timeframe')).toHaveText('Native 1h public candles');
  await expect(page.locator('#chart-summary-count')).toHaveText('2 displayed');
  await expect(page.locator('#chart-summary-origin')).toHaveText('Historical public REST page');
  await expect(page.locator('#chart-summary-window')).toContainText('01 Jan');
  await expect(page.locator('#chart-summary-range')).toHaveText('41,900 to 42,200');
  await expect(page.locator('#chart-summary-volume')).toHaveText('Latest 13.2 · Peak 13.2');
  await expect(page.locator('#chart-summary-latest')).toHaveText(
    'O 42,050 H 42,200 L 42,000 C 42,120 V 13.2'
  );
  await expect(page.locator('#chart-a11y-summary')).toContainText(
    '2 displayed 1h candles for BTC-USDT-PERP from Binance USD-M.'
  );
  await expect(page.locator('#chart-a11y-summary')).toContainText('Native 1h public candles.');
  await expect(page.locator('#chart-a11y-summary')).toContainText(
    'Displayed data origin: Historical public REST page.'
  );
  await expect(page.locator('#chart-a11y-summary')).toContainText(
    'Public volume ranges up to 13.2; latest volume 13.2.'
  );
  expect(catalogRequests()).toBe(1);
  expect(candleRequests).toBe(1);
});

test('renders each public candle quality issue with its UTC evidence', async ({ page }) => {
  await routeBinanceCatalog(page);
  await page.route('https://fapi.binance.com/fapi/v1/klines?**', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify([
        [1704067200000, '42000', '42100', '41900', '42050', '12.5', 1704070799999],
        [1704067200000, '42000', '42100', '41900', '42050', '12.5', 1704070799999],
        [1704074400000, '42120', '42240', '42100', '42200', '11.4', 1704077999999]
      ])
    });
  });

  await page.goto('/');
  await page.getByRole('button', { name: 'Load instruments' }).click();
  await page.getByRole('button', { name: 'Load history' }).click();

  await expect(page.locator('#quality-state')).toHaveText('2 issues: duplicate, gap');
  await expect(page.locator('#quality-issues')).toContainText('Duplicate candle at');
  await expect(page.locator('#quality-issues')).toContainText('Missing candles from');
  await expect(page.locator('#quality-issues li')).toHaveCount(2);
  await expect(page.locator('.chart-gap')).toHaveCount(1);
  await expect(page.locator('#chart-summary-gaps')).toHaveText('1 missing interval');
  await expect(page.locator('#chart-canvas')).toHaveAttribute('aria-label', /1 visible time gap/);
});

test('updates the market selection without starting a request', async ({ page }) => {
  let requests = 0;
  await page.route('https://www.okx.com/api/v5/market/candles?**', async (route) => {
    requests += 1;
    await route.abort();
  });

  await page.goto('/');
  await page.getByLabel('Market data source').selectOption('okx');
  await page.getByRole('button', { name: 'ETH / USDT' }).last().click();
  await page.getByRole('button', { name: '4h' }).click();

  await expect(
    page.getByText(
      'Timeframe changed. Choose Verify and load to verify the selection and load history.'
    )
  ).toBeVisible();
  await expect(page.getByText('OKX swaps · ETH-USDT-PERP · 4h · UTC')).toBeVisible();
  expect(requests).toBe(0);
});

test('focuses and commits instrument selection from the advertised shortcut without requesting data', async ({
  page
}) => {
  const catalogRequests = await routeBinanceCatalog(page);
  let candleRequests = 0;
  await page.route('https://fapi.binance.com/fapi/v1/klines?**', async (route) => {
    candleRequests += 1;
    await route.abort();
  });

  await page.goto('/');
  await page.keyboard.press('Control+K');
  await expect(page.locator('#instrument-input')).toBeFocused();
  await page.locator('#instrument-input').fill('ETH-USDT-PERP');
  await page.locator('#instrument-input').press('Enter');

  await expect(
    page.getByText(
      'Instrument changed. Choose Verify and load to verify the new selection and load history.'
    )
  ).toBeVisible();
  await expect(page.getByText('Binance USD-M · ETH-USDT-PERP · 1h · UTC')).toBeVisible();
  expect(catalogRequests()).toBe(0);
  expect(candleRequests).toBe(0);

  await page.locator('#instrument-input').fill('SOL-USDT-PERP');
  await page.locator('#instrument-input').press('Escape');
  await expect(page.locator('#instrument-input')).toHaveValue('ETH-USDT-PERP');
});

test('keeps chart diagnostics available on mobile after the inspector is hidden', async ({
  page
}) => {
  await page.setViewportSize({ width: 640, height: 720 });
  await routeBinanceCatalog(page);
  await page.route('https://fapi.binance.com/fapi/v1/klines?**', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify([
        [1704067200000, '42000', '42100', '41900', '42050', '12.5', 1704070799999],
        [1704070800000, '42050', '42200', '42000', '42120', '13.2', 1704074399999]
      ])
    });
  });

  await page.goto('/');
  await expect(page.locator('.inspector-panel')).toBeHidden();
  await expect(page.locator('#mobile-diagnostics')).toBeVisible();
  await page.getByRole('button', { name: 'Verify and load' }).click();
  await expect(page.locator('#mobile-diagnostics-state')).toHaveText('Loaded');

  await page.locator('#mobile-diagnostics > summary').click();
  await expect(page.locator('#mobile-diagnostics')).toHaveAttribute('open', '');
  await expect(page.locator('#mobile-diagnostics-selection')).toHaveText(
    'Binance USD-M · BTC-USDT-PERP · 1h'
  );
  await expect(page.locator('#mobile-diagnostics-candles')).toHaveText('2 displayed');
  await expect(page.locator('#mobile-diagnostics-origin')).toHaveText(
    'Historical public REST page'
  );
  await expect(page.locator('#mobile-diagnostics-gaps')).toHaveText('No gaps detected');
  await expect(page.locator('#mobile-diagnostics-timeframe')).toHaveText(
    'Native 1h public candles'
  );
  await expect(page.locator('#mobile-diagnostics-quality')).toHaveText('No issues reported');
  await expect(page.locator('#mobile-diagnostics-stream')).toHaveText('Not connected');
});

test('loads and merges an earlier historical page with an exclusive cursor', async ({ page }) => {
  /** @type {string[]} */
  const requestUrls = [];
  await routeBinanceCatalog(page);
  await page.route('https://fapi.binance.com/fapi/v1/klines?**', async (route) => {
    const url = route.request().url();
    requestUrls.push(url);
    const olderPage = new URL(url).searchParams.has('endTime');
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify(
        olderPage
          ? [
              [1704067200000, '41800', '41900', '41700', '41850', '11.2', 1704070799999],
              [1704070800000, '41850', '42020', '41800', '42000', '11.8', 1704074399999]
            ]
          : [
              [1704074400000, '42000', '42100', '41900', '42050', '12.5', 1704077999999],
              [1704078000000, '42050', '42200', '42000', '42120', '13.2', 1704081599999]
            ]
      )
    });
  });

  await page.goto('/');
  await page.getByRole('button', { name: 'Load instruments' }).click();
  await expect(page.getByText('Instrument catalog loaded', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Load history' }).click();
  await expect(page.getByRole('button', { name: 'Load earlier' })).toBeEnabled();

  await page.getByRole('button', { name: 'Load earlier' }).click();

  await expect(page.getByText('Earlier history loaded')).toBeVisible();
  await expect(page.getByText('4 loaded')).toBeVisible();
  await expect(page.locator('.candle')).toHaveCount(4);
  expect(requestUrls).toHaveLength(2);
  expect(new URL(requestUrls[1]).searchParams.get('endTime')).toBe('1704074399999');
});

test('blocks historical requests for an unlisted instrument', async ({ page }) => {
  let candleRequests = 0;
  await routeBinanceCatalog(page);
  await page.route('https://fapi.binance.com/fapi/v1/klines?**', async (route) => {
    candleRequests += 1;
    await route.abort();
  });

  await page.goto('/');
  await page.getByRole('button', { name: 'Load instruments' }).click();
  await expect(page.getByText('Instrument catalog loaded', { exact: true })).toBeVisible();
  await page.locator('#instrument-input').fill('SOL-USDT-PERP');
  await page.locator('#instrument-input').press('Tab');

  await expect(page.locator('#quality-instrument')).toHaveText('Not listed');
  await expect(page.getByRole('button', { name: 'Load history' })).toBeDisabled();
  expect(candleRequests).toBe(0);
});

test('recovers public updates with a reconciled REST catch-up page', async ({ page }) => {
  await page.addInitScript(() => {
    class MockWebSocket extends EventTarget {
      /** @param {string} url */
      constructor(url) {
        super();
        Object.defineProperty(window, '__candleForgeStreamSocket', {
          configurable: true,
          value: this
        });
        Object.defineProperty(window, '__candleForgeStreamUrl', {
          configurable: true,
          value: url
        });
        queueMicrotask(() => this.dispatchEvent(new Event('open')));
      }

      send() {}

      close() {
        this.dispatchEvent(new Event('close'));
      }
    }

    Object.defineProperty(window, 'WebSocket', { configurable: true, value: MockWebSocket });
  });
  await routeBinanceCatalog(page);
  let candleRequests = 0;
  await page.route('https://fapi.binance.com/fapi/v1/klines?**', async (route) => {
    candleRequests += 1;
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify(
        candleRequests === 1
          ? [
              [1704067200000, '42000', '42100', '41900', '42050', '12.5', 1704070799999],
              [1704070800000, '42050', '42200', '42000', '42120', '13.2', 1704074399999]
            ]
          : [
              [1704067200000, '42000', '42100', '41900', '42050', '12.5', 1704070799999],
              [1704070800000, '42050', '42200', '42000', '42120', '13.2', 1704074399999],
              [1704074400000, '42120', '42240', '42100', '42200', '11.4', 1704077999999],
              [1704078000000, '42200', '42300', '42180', '42260', '12.1', 1704081599999]
            ]
      )
    });
  });

  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Connect updates' })).toBeDisabled();
  await page.getByRole('button', { name: 'Load instruments' }).click();
  await page.getByRole('button', { name: 'Load history' }).click();
  await expect(page.getByRole('button', { name: 'Connect updates' })).toBeEnabled();

  await page.getByRole('button', { name: 'Connect updates' }).click();
  await expect(page.getByText('Public updates connected', { exact: true })).toBeVisible();
  await expect(page.locator('#stream-connected')).not.toHaveText('Not available');
  await expect(page.locator('#stream-freshness')).toHaveText('Awaiting first candle update');
  await expect(page.locator('#stream-recovery')).toHaveText('No recovery needed');
  await expect
    .poll(() => page.evaluate(() => Reflect.get(window, '__candleForgeStreamUrl')))
    .toBe('wss://fstream.binance.com/ws/btcusdt@kline_1h');

  await page.evaluate(() => {
    const socket = /** @type {EventTarget} */ (Reflect.get(window, '__candleForgeStreamSocket'));
    socket.dispatchEvent(
      new MessageEvent('message', {
        data: JSON.stringify({
          e: 'kline',
          k: {
            t: 1704074400000,
            T: 1704077999999,
            o: '42120',
            h: '42240',
            l: '42100',
            c: '42200',
            v: '11.4',
            x: false
          }
        })
      })
    );
  });

  await expect(page.locator('.candle')).toHaveCount(3);
  await expect(page.locator('.volume-bar')).toHaveCount(3);
  await expect(page.locator('#chart-summary-count')).toHaveText('3 displayed');
  await expect(page.locator('#chart-summary-origin')).toHaveText('Public stream update');
  await expect(page.locator('.price-readout span')).toHaveText(
    'Latest candle incomplete · Public stream update'
  );
  await expect(page.locator('#stream-last-update')).not.toHaveText('Not available');
  await expect(page.locator('#stream-freshness')).toContainText('Fresh');
  await page.evaluate(() => {
    const socket = /** @type {EventTarget} */ (Reflect.get(window, '__candleForgeStreamSocket'));
    socket.dispatchEvent(new Event('close'));
  });
  await expect(page.getByText('Public updates recovered', { exact: true })).toBeVisible();
  await expect(page.locator('.candle')).toHaveCount(4);
  await expect(page.locator('.volume-bar')).toHaveCount(4);
  await expect(page.locator('#chart-summary-count')).toHaveText('4 displayed');
  await expect(page.locator('#chart-summary-origin')).toHaveText('Public REST reconciliation');
  await expect(page.locator('.price-readout span')).toHaveText(
    'Latest candle complete · Public REST reconciliation'
  );
  await expect(page.locator('#stream-recovery')).toContainText('Recovery 1 completed');
  expect(candleRequests).toBe(2);
  await page.evaluate(() => {
    const socket = /** @type {EventTarget} */ (Reflect.get(window, '__candleForgeStreamSocket'));
    socket.dispatchEvent(new MessageEvent('message', { data: '{' }));
  });
  await expect(page.getByText('Public update rejected', { exact: true })).toBeVisible();
  await expect(page.locator('#stream-state')).toHaveText('Live public updates');
  await expect(page.locator('#stream-last-issue')).toContainText('Rejected');
  await expect(page.locator('.candle')).toHaveCount(4);
  await page.evaluate(() => {
    const socket = /** @type {EventTarget} */ (Reflect.get(window, '__candleForgeStreamSocket'));
    socket.dispatchEvent(
      new MessageEvent('message', {
        data: JSON.stringify({
          e: 'kline',
          k: {
            t: 1704078000000,
            T: 1704081599999,
            o: '42200',
            h: '42300',
            l: '42180',
            c: '42260',
            v: '12.1',
            x: false
          }
        })
      })
    );
  });
  await expect(page.getByText('Public updates resumed', { exact: true })).toBeVisible();
  await expect(page.locator('#stream-last-issue')).toContainText('valid update');
  await page.evaluate(() => {
    const socket = /** @type {EventTarget} */ (Reflect.get(window, '__candleForgeStreamSocket'));
    socket.dispatchEvent(
      new MessageEvent('message', {
        data: JSON.stringify({
          e: 'kline',
          k: {
            t: 1704067200000,
            T: 1704070799999,
            o: '42000',
            h: '42100',
            l: '41900',
            c: '42090',
            v: '12.5',
            x: true
          }
        })
      })
    );
  });
  await expect(page.locator('#quality-state')).toHaveText('1 issue: provider_disagreement');
  await expect(page.locator('#chart-summary-markers')).toHaveText('1 source-quality marker');
  await expect(
    page.locator('.quality-marker[data-quality-type="provider_disagreement"]')
  ).toHaveCount(1);
  await expect(page.locator('#chart-a11y-summary')).toContainText(
    '1 source-quality marker is visible at affected candle times.'
  );
  await page.getByRole('button', { name: 'Disconnect updates' }).click();
  await expect(page.getByText('Public updates disconnected', { exact: true })).toBeVisible();
});
