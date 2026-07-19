import './style.css';
import { aggregateCandles } from '@candleforge/market-data/aggregation.js';
import {
  buildPublicCandleStreamRequest,
  loadHistoricalCandles,
  loadPublicInstruments,
  parsePublicCandleStreamMessage
} from '@candleforge/market-data/adapters.js';
import { reconcileCandleUpdates } from '@candleforge/market-data/historical.js';
import { createPublicCandleStream } from '@candleforge/market-data/stream.js';
import { describeTimeframeProvenance } from '@candleforge/market-data/timeframes.js';
import {
  createJsonFetchExecutor,
  createReadOnlyTransport
} from '@candleforge/market-data/transport.js';

/** @typedef {'binance' | 'okx'} Exchange */
/** @typedef {{ exchange: Exchange, normalizedInstrument: string, timeframe: string }} Selection */
/** @typedef {import('@candleforge/market-data/contracts.js').Candle} Candle */
/** @typedef {{ type: string, openTimeUtcMs?: number, fromUtcMs?: number, toUtcMs?: number, reason?: string, timeframe?: string }} CandleQualityIssue */
/** @typedef {{ sourceCandles: Candle[], candles: Candle[], issues: CandleQualityIssue[], providerRequest: { url: string }, previousCursor: { exchange: Exchange, beforeOpenTimeUtcMs: number } | null, pages: number }} History */
/** @typedef {{ normalizedId: string, active: boolean, tickSize: string, quantityStep: string, minimumQuantity: string }} PublicInstrument */
/** @typedef {{ close: () => void, reconnect: () => void }} StreamSubscription */

const STREAM_STALE_AFTER_MS = 90_000;
const STREAM_WATCHDOG_INTERVAL_MS = 15_000;

/** @type {Record<Exchange, { label: string, marketLabel: string, sourceId: string, timeframes: string[] }>} */
const EXCHANGES = Object.freeze({
  binance: {
    label: 'Binance USD-M',
    marketLabel: 'USDT perpetual',
    sourceId: 'binance-public-usdm',
    timeframes: ['5m', '15m', '1h', '4h', '8h', '1d']
  },
  okx: {
    label: 'OKX swaps',
    marketLabel: 'USDT swap',
    sourceId: 'okx-public-swap',
    timeframes: ['5m', '15m', '1h', '4h', '8h', '1d']
  }
});

/** @type {Array<{ exchange: Exchange, normalizedInstrument: string }>} */
const WATCHLIST = [
  { exchange: 'binance', normalizedInstrument: 'BTC-USDT-PERP' },
  { exchange: 'binance', normalizedInstrument: 'ETH-USDT-PERP' },
  { exchange: 'okx', normalizedInstrument: 'BTC-USDT-PERP' },
  { exchange: 'okx', normalizedInstrument: 'ETH-USDT-PERP' }
];

const TOOLS = [
  ['cursor', 'Cursor', '↖', true],
  ['crosshair', 'Crosshair', '＋', true],
  ['trend', 'Trend line', '╱', false],
  ['ray', 'Extended line', '→', false],
  ['horizontal', 'Horizontal line', '―', false],
  ['vertical', 'Vertical line', '│', false],
  ['rectangle', 'Rectangle', '□', false],
  ['fib', 'Fibonacci retracement', 'ƒ', false],
  ['text', 'Text annotation', 'T', false],
  ['note', 'Note', '▤', false],
  ['measure', 'Price and date measurement', '⌗', false],
  ['eraser', 'Eraser', '⌫', false]
];

const app = document.querySelector('#app');
if (!app) throw new Error('CandleForge application root is missing.');

app.innerHTML = `
  <main class="workstation">
    <header class="command-bar">
      <a class="brand" href="#chart" aria-label="CandleForge chart workspace"><span class="brand-mark">CF</span><span>CandleForge</span></a>
      <label class="source-control"><span>Source</span><select id="exchange-select" aria-label="Market data source"><option value="binance">Binance USD-M</option><option value="okx">OKX swaps</option></select></label>
      <label class="symbol-search"><span class="sr-only">Instrument</span><input id="instrument-input" value="BTC-USDT-PERP" list="instrument-options" autocomplete="off" aria-describedby="instrument-help" aria-keyshortcuts="Control+K Meta+K" /><kbd>Ctrl/⌘ K</kbd></label>
      <datalist id="instrument-options"></datalist>
      <span class="sr-only" id="instrument-help">Press Control or Command K to focus this field. Use the normalized perpetual instrument format, for example BTC-USDT-PERP.</span>
      <button class="compact-button" type="button" id="load-instruments-button">Load instruments</button>
      <button class="accent-button primary-load" type="button" id="load-button">Verify and load</button>
      <div class="bar-spacer"></div>
      <button class="compact-button" type="button" aria-label="Workspace persistence unavailable" disabled>Workspace unavailable</button>
      <button class="icon-button" type="button" aria-label="Settings unavailable" disabled>⚙</button>
    </header>

    <section class="data-status" id="data-status" data-state="ready" aria-label="Data status">
      <span class="state-dot" aria-hidden="true"></span><strong id="data-state-label">Ready to verify</strong>
      <span id="data-status-message">No request sent. Choose Verify and load to verify the selected source and load history.</span>
      <span class="status-end" id="data-status-context">Binance USD-M · BTC-USDT-PERP · 1h · UTC</span>
    </section>

    <section class="workspace-grid">
      <aside class="watchlist-panel" aria-label="Watchlist">
        <div class="panel-heading"><span>Watchlist</span><button class="icon-button" type="button" aria-label="Add symbol unavailable until watchlists are implemented" disabled>+</button></div>
        <div class="watchlist-label">Public markets</div>
        <div id="watchlist-rows"></div>
        <p class="panel-note">Verify and load checks the selected public catalog, then loads history. Selecting a market does not request data.</p>
      </aside>

      <section class="chart-area" id="chart" aria-label="Market chart workspace">
        <div class="chart-command-row">
          <div class="instrument"><strong id="instrument-name">BTC / USDT</strong><span id="instrument-provenance">Binance USD-M · USDT perpetual</span></div>
          <div class="timeframes" id="timeframe-controls" role="group" aria-label="Chart timeframe"></div>
          <div class="chart-actions"><button type="button" id="load-earlier-button" disabled>Load earlier</button><button type="button" id="stream-button" disabled>Connect updates</button><button type="button" aria-label="Indicators unavailable until studies are implemented" disabled>Indicators unavailable</button><button type="button" aria-label="Save workspace unavailable" disabled>Save unavailable</button></div>
        </div>
        <details class="mobile-diagnostics" id="mobile-diagnostics">
          <summary><span>Market diagnostics</span><span id="mobile-diagnostics-state">Ready to verify</span></summary>
          <dl><div><dt>Selection</dt><dd id="mobile-diagnostics-selection">Binance USD-M · BTC-USDT-PERP · 1h</dd></div><div><dt>Displayed</dt><dd id="mobile-diagnostics-candles">Not loaded</dd></div><div><dt>Origin</dt><dd id="mobile-diagnostics-origin">Not available</dd></div><div><dt>Gaps</dt><dd id="mobile-diagnostics-gaps">Not available</dd></div><div><dt>Markers</dt><dd id="mobile-diagnostics-markers">Not available</dd></div><div><dt>Timeframe</dt><dd id="mobile-diagnostics-timeframe">Not loaded</dd></div><div><dt>Quality</dt><dd id="mobile-diagnostics-quality">Not available</dd></div><div><dt>Public stream</dt><dd id="mobile-diagnostics-stream">Not connected</dd></div></dl>
        </details>
        <div class="chart-shell">
          <nav class="drawing-toolbar" aria-label="Chart drawing tools">
            ${TOOLS.map(([id, label, glyph, available], index) => `<button type="button" class="tool ${index === 0 ? 'active' : ''}" data-tool="${id}" aria-label="${available ? label : `${label} unavailable until the drawing system is implemented`}" aria-pressed="${index === 0}" ${available ? '' : 'disabled'}><span aria-hidden="true">${glyph}</span><span class="tooltip">${available ? label : `${label}: unavailable`}</span></button>`).join('')}
            <span class="tool-separator"></span>
            <button type="button" class="tool" aria-label="Undo unavailable until drawings are implemented" disabled><span aria-hidden="true">↶</span><span class="tooltip">Undo: unavailable</span></button>
            <button type="button" class="tool" aria-label="Redo unavailable until drawings are implemented" disabled><span aria-hidden="true">↷</span><span class="tooltip">Redo: unavailable</span></button>
          </nav>
          <div class="chart-canvas" tabindex="0" aria-label="No historical candles loaded" aria-describedby="chart-a11y-summary" id="chart-canvas"><div id="chart-content" class="chart-stage"></div><p class="sr-only" id="chart-a11y-summary">No historical candles are loaded.</p></div>
        </div>
      </section>

      <aside class="inspector-panel" aria-label="Chart inspector">
        <div class="panel-heading"><span>Inspector</span><button class="icon-button" type="button" aria-label="Inspector controls unavailable" disabled>×</button></div>
        <section class="inspector-section"><h2>Selection</h2><p id="selection-summary">Choose a source, instrument, and supported timeframe, then load historical data.</p></section>
        <section class="inspector-section"><h2>Studies</h2><p>Indicators unavailable until the studies system is implemented.</p><button class="subtle-action" type="button" disabled>+ Add indicator unavailable</button></section>
        <section class="inspector-section"><h2>Instrument</h2><dl class="quality-list"><div><dt>Catalog</dt><dd id="quality-catalog">Not loaded</dd></div><div><dt>Selection</dt><dd id="quality-instrument">Verification required</dd></div></dl></section>
        <section class="inspector-section"><h2>Chart summary</h2><dl class="quality-list"><div><dt>Displayed</dt><dd id="chart-summary-count">Not loaded</dd></div><div><dt>Origin</dt><dd id="chart-summary-origin">Not available</dd></div><div><dt>Window</dt><dd id="chart-summary-window">Not available</dd></div><div><dt>Gaps</dt><dd id="chart-summary-gaps">Not available</dd></div><div><dt>Markers</dt><dd id="chart-summary-markers">Not available</dd></div><div><dt>Range</dt><dd id="chart-summary-range">Not available</dd></div><div><dt>Volume</dt><dd id="chart-summary-volume">Not available</dd></div><div><dt>Latest OHLCV</dt><dd id="chart-summary-latest">Not available</dd></div></dl></section>
        <section class="inspector-section"><h2>Public stream</h2><dl class="quality-list"><div><dt>State</dt><dd id="stream-state">Not connected</dd></div><div><dt>Connected</dt><dd id="stream-connected">Not available</dd></div><div><dt>Last update</dt><dd id="stream-last-update">Not available</dd></div><div><dt>Freshness</dt><dd id="stream-freshness">Not available</dd></div><div><dt>Recovery</dt><dd id="stream-recovery">Not required</dd></div><div><dt>Last issue</dt><dd id="stream-last-issue">None</dd></div></dl></section>
        <section class="inspector-section"><h2>Data quality</h2><dl class="quality-list"><div><dt>Source</dt><dd id="quality-source">Not loaded</dd></div><div><dt>Timeframe</dt><dd id="quality-timeframe">Not loaded</dd></div><div><dt>Request</dt><dd id="quality-request">Not sent</dd></div><div><dt>Candles</dt><dd id="quality-candles">Not loaded</dd></div><div><dt>Latest</dt><dd id="quality-latest">Not available</dd></div><div><dt>Quality</dt><dd id="quality-state">Not available</dd></div></dl><ul class="quality-issues" id="quality-issues" aria-label="Candle quality details"><li>No quality issues reported.</li></ul></section>
      </aside>
    </section>

    <section class="analysis-dock" aria-label="Instrument summary">
      <div class="dock-tabs" role="tablist" aria-label="Analysis panels unavailable"><button role="tab" aria-selected="true" type="button">Instrument</button><button role="tab" aria-selected="false" type="button" disabled>Studies</button><button role="tab" aria-selected="false" type="button" disabled>Notes</button><button role="tab" aria-selected="false" type="button" disabled>Strategy research</button></div>
      <div class="dock-content"><dl><div><dt>Exchange</dt><dd id="summary-exchange">Binance USD-M</dd></div><div><dt>Market</dt><dd id="summary-market">USDT perpetual</dd></div><div><dt>Instrument</dt><dd id="summary-instrument">BTC-USDT-PERP</dd></div><div><dt>Timeframe</dt><dd id="summary-timeframe">1h</dd></div></dl><p id="summary-note">Public historical REST data only. No live feed, execution, account, or paper-trading connection.</p></div>
    </section>
    <div class="live-region" id="live-region" aria-live="polite"></div>
  </main>`;

/** @template {Element} T @param {string} selector @param {{ new (): T }} constructor @returns {T} */
function element(selector, constructor) {
  const found = document.querySelector(selector);
  if (!(found instanceof constructor)) throw new Error(`Missing required element: ${selector}`);
  return found;
}

const exchangeSelect = element('#exchange-select', HTMLSelectElement);
const instrumentInput = element('#instrument-input', HTMLInputElement);
const instrumentOptions = element('#instrument-options', HTMLDataListElement);
const loadInstrumentsButton = element('#load-instruments-button', HTMLButtonElement);
const loadButton = element('#load-button', HTMLButtonElement);
const loadEarlierButton = element('#load-earlier-button', HTMLButtonElement);
const streamButton = element('#stream-button', HTMLButtonElement);
const watchlistRows = element('#watchlist-rows', HTMLElement);
const timeframeControls = element('#timeframe-controls', HTMLElement);
const chartCanvas = element('#chart-canvas', HTMLElement);
const chartContent = element('#chart-content', HTMLElement);
const chartA11ySummary = element('#chart-a11y-summary', HTMLElement);
const mobileDiagnosticsState = element('#mobile-diagnostics-state', HTMLElement);
const mobileDiagnosticsSelection = element('#mobile-diagnostics-selection', HTMLElement);
const mobileDiagnosticsCandles = element('#mobile-diagnostics-candles', HTMLElement);
const mobileDiagnosticsOrigin = element('#mobile-diagnostics-origin', HTMLElement);
const mobileDiagnosticsGaps = element('#mobile-diagnostics-gaps', HTMLElement);
const mobileDiagnosticsMarkers = element('#mobile-diagnostics-markers', HTMLElement);
const mobileDiagnosticsTimeframe = element('#mobile-diagnostics-timeframe', HTMLElement);
const mobileDiagnosticsQuality = element('#mobile-diagnostics-quality', HTMLElement);
const mobileDiagnosticsStream = element('#mobile-diagnostics-stream', HTMLElement);
const dataStatus = element('#data-status', HTMLElement);
const dataStateLabel = element('#data-state-label', HTMLElement);
const dataStatusMessage = element('#data-status-message', HTMLElement);
const dataStatusContext = element('#data-status-context', HTMLElement);
const instrumentName = element('#instrument-name', HTMLElement);
const instrumentProvenance = element('#instrument-provenance', HTMLElement);
const selectionSummary = element('#selection-summary', HTMLElement);
const qualityCatalog = element('#quality-catalog', HTMLElement);
const qualityInstrument = element('#quality-instrument', HTMLElement);
const chartSummaryCount = element('#chart-summary-count', HTMLElement);
const chartSummaryOrigin = element('#chart-summary-origin', HTMLElement);
const chartSummaryWindow = element('#chart-summary-window', HTMLElement);
const chartSummaryGaps = element('#chart-summary-gaps', HTMLElement);
const chartSummaryMarkers = element('#chart-summary-markers', HTMLElement);
const chartSummaryRange = element('#chart-summary-range', HTMLElement);
const chartSummaryVolume = element('#chart-summary-volume', HTMLElement);
const chartSummaryLatest = element('#chart-summary-latest', HTMLElement);
const streamStateElement = element('#stream-state', HTMLElement);
const streamConnected = element('#stream-connected', HTMLElement);
const streamLastUpdate = element('#stream-last-update', HTMLElement);
const streamFreshness = element('#stream-freshness', HTMLElement);
const streamRecovery = element('#stream-recovery', HTMLElement);
const streamLastIssue = element('#stream-last-issue', HTMLElement);
const qualitySource = element('#quality-source', HTMLElement);
const qualityTimeframe = element('#quality-timeframe', HTMLElement);
const qualityRequest = element('#quality-request', HTMLElement);
const qualityCandles = element('#quality-candles', HTMLElement);
const qualityLatest = element('#quality-latest', HTMLElement);
const qualityState = element('#quality-state', HTMLElement);
const qualityIssues = element('#quality-issues', HTMLUListElement);
const summaryExchange = element('#summary-exchange', HTMLElement);
const summaryMarket = element('#summary-market', HTMLElement);
const summaryInstrument = element('#summary-instrument', HTMLElement);
const summaryTimeframe = element('#summary-timeframe', HTMLElement);
const summaryNote = element('#summary-note', HTMLElement);
const live = element('#live-region', HTMLElement);

/** @type {Selection} */
let selection = { exchange: 'binance', normalizedInstrument: 'BTC-USDT-PERP', timeframe: '1h' };
/** @type {AbortController | null} */
let activeController = null;
let requestRevision = 0;
/** @type {History | null} */
let history = null;
/** @type {'historical_rest' | 'public_stream' | 'reconciled_rest'} */
let chartDataOrigin = 'historical_rest';
/** @type {Map<Exchange, PublicInstrument[]>} */
const catalogs = new Map();
/** @type {StreamSubscription | null} */
let streamSubscription = null;
let streamState = 'Not connected';
let streamIsLive = false;
/** @type {number | null} */
let streamLastUpdateUtcMs = null;
/** @type {number | null} */
let streamConnectedUtcMs = null;
/** @type {ReturnType<typeof setInterval> | null} */
let streamWatchdog = null;
/** @type {AbortController | null} */
let streamRecoveryController = null;
let streamSessionRevision = 0;
let streamNeedsCatchUp = false;
let streamRecoveryCount = 0;
let streamRecoverySummary = 'Not required';
/** @type {number | null} */
let streamLastIssueUtcMs = null;
/** @type {number | null} */
let streamIssueResolvedUtcMs = null;
const transport =
  typeof globalThis.fetch === 'function'
    ? createReadOnlyTransport({ execute: createJsonFetchExecutor(globalThis.fetch) })
    : null;
const candleStream =
  typeof globalThis.WebSocket === 'function'
    ? createPublicCandleStream({ createSocket: (url) => new globalThis.WebSocket(url) })
    : null;

renderSelection();
renderEmptyChart();
setControlsLoading(false);

exchangeSelect.addEventListener('change', () => {
  if (!(exchangeSelect.value in EXCHANGES)) return;
  updateSelection(
    { exchange: /** @type {Exchange} */ (exchangeSelect.value) },
    'Data source changed. Choose Verify and load to verify the new source and load history.'
  );
});

instrumentInput.addEventListener('change', commitInstrumentSelection);
instrumentInput.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter') return;
  event.preventDefault();
  commitInstrumentSelection();
});

function commitInstrumentSelection() {
  const normalizedInstrument = normalizeInstrument(instrumentInput.value);
  if (!normalizedInstrument)
    return renderError('Enter an instrument such as BTC-USDT-PERP before loading data.');
  if (normalizedInstrument === selection.normalizedInstrument) return;
  updateSelection(
    { normalizedInstrument },
    'Instrument changed. Choose Verify and load to verify the new selection and load history.'
  );
}

loadInstrumentsButton.addEventListener('click', loadInstruments);
loadButton.addEventListener('click', loadSelectedMarket);
loadEarlierButton.addEventListener('click', () => loadHistory(true));
streamButton.addEventListener('click', toggleStream);

document.querySelectorAll('.tool[data-tool]:not(:disabled)').forEach((button) =>
  button.addEventListener('click', () => {
    document.querySelectorAll('.tool[data-tool]').forEach((tool) => {
      tool.classList.remove('active');
      tool.setAttribute('aria-pressed', 'false');
    });
    button.classList.add('active');
    button.setAttribute('aria-pressed', 'true');
    const label = button.getAttribute('aria-label') ?? 'Tool';
    selectionSummary.textContent = `${label} selected. Press Escape to return to the cursor.`;
    live.textContent = `${label} selected`;
  })
);

document.addEventListener('keydown', (event) => {
  if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    instrumentInput.focus();
    instrumentInput.select();
    live.textContent = 'Instrument search focused.';
    return;
  }
  if (event.key === 'Escape' && document.activeElement === instrumentInput) {
    event.preventDefault();
    instrumentInput.value = selection.normalizedInstrument;
    instrumentInput.blur();
    live.textContent = 'Instrument search cancelled.';
    return;
  }
  if (event.key !== 'Escape') return;
  if (activeController) return activeController.abort();
  element('[data-tool="cursor"]', HTMLButtonElement).click();
  live.textContent = 'Drawing operation cancelled. Cursor selected.';
});

/** @param {Partial<Selection>} next @param {string} message */
function updateSelection(next, message) {
  activeController?.abort();
  stopStream();
  requestRevision += 1;
  selection = { ...selection, ...next };
  history = null;
  chartDataOrigin = 'historical_rest';
  loadEarlierButton.disabled = true;
  renderSelection();
  renderEmptyChart();
  renderReady(message);
  setControlsLoading(false);
}

function renderSelection() {
  const source = EXCHANGES[selection.exchange];
  exchangeSelect.value = selection.exchange;
  instrumentInput.value = selection.normalizedInstrument;
  loadInstrumentsButton.dataset.catalogLoaded = String(catalogs.has(selection.exchange));
  instrumentName.textContent = displayInstrument(selection.normalizedInstrument);
  instrumentProvenance.textContent = `${source.label} · ${source.marketLabel}`;
  dataStatusContext.textContent = `${source.label} · ${selection.normalizedInstrument} · ${selection.timeframe} · UTC`;
  summaryExchange.textContent = source.label;
  summaryMarket.textContent = source.marketLabel;
  summaryInstrument.textContent = selection.normalizedInstrument;
  summaryTimeframe.textContent = selection.timeframe;
  const catalog = catalogs.get(selection.exchange) ?? [];
  instrumentOptions.innerHTML = catalog
    .filter((instrument) => instrument.active)
    .map((instrument) => `<option value="${instrument.normalizedId}"></option>`)
    .join('');
  watchlistRows.innerHTML = WATCHLIST.map(({ exchange, normalizedInstrument }) => {
    const itemSource = EXCHANGES[exchange];
    const instrument = catalogs
      .get(exchange)
      ?.find((candidate) => candidate.normalizedId === normalizedInstrument);
    const selected =
      exchange === selection.exchange && normalizedInstrument === selection.normalizedInstrument;
    const verification = !catalogs.has(exchange)
      ? 'Catalog not loaded'
      : instrument?.active
        ? 'Verified active'
        : instrument
          ? 'Unavailable'
          : 'Not listed';
    return `<button class="watch-row ${selected ? 'selected' : ''}" type="button" data-exchange="${exchange}" data-symbol="${normalizedInstrument}" aria-pressed="${selected}"><span><b>${displayInstrument(normalizedInstrument)}</b><small>${itemSource.marketLabel}</small></span><span class="quote"><b>${verification}</b><small>Public metadata</small></span></button>`;
  }).join('');
  watchlistRows.querySelectorAll('.watch-row').forEach((row) =>
    row.addEventListener('click', () => {
      if (!(row instanceof HTMLButtonElement)) return;
      const exchange = row.dataset.exchange;
      const normalizedInstrument = row.dataset.symbol;
      if (!exchange || !normalizedInstrument || !(exchange in EXCHANGES)) return;
      updateSelection(
        { exchange: /** @type {Exchange} */ (exchange), normalizedInstrument },
        'Market selected. Choose Verify and load to verify it and load history.'
      );
    })
  );
  timeframeControls.innerHTML = source.timeframes
    .map(
      (timeframe) =>
        `<button type="button" data-timeframe="${timeframe}" class="${timeframe === selection.timeframe ? 'active' : ''}" aria-pressed="${timeframe === selection.timeframe}">${timeframe}</button>`
    )
    .join('');
  timeframeControls.querySelectorAll('button').forEach((button) =>
    button.addEventListener('click', () => {
      const timeframe = button.dataset.timeframe;
      if (timeframe)
        updateSelection(
          { timeframe },
          catalogs.has(selection.exchange)
            ? 'Timeframe changed. Load history for the verified selection.'
            : 'Timeframe changed. Choose Verify and load to verify the selection and load history.'
        );
    })
  );
  renderCatalogState();
  renderMobileDiagnostics();
}

async function loadSelectedMarket() {
  if (!catalogs.has(selection.exchange) && !(await loadInstruments())) return;
  if (!selectedInstrument()?.active) {
    return renderCatalogRequired(
      'The selected instrument is not active in the verified public catalog and cannot load history.'
    );
  }
  await loadHistory();
}

async function loadInstruments() {
  if (!transport) {
    renderCatalogError('This browser cannot load public metadata because fetch is unavailable.');
    return false;
  }

  const sourceExchange = selection.exchange;
  const revision = ++requestRevision;
  const controller = new AbortController();
  activeController?.abort();
  activeController = controller;
  setControlsLoading(true);
  setStatus(
    'loading',
    'Loading instruments',
    'Requesting the public instrument catalog for the selected source.'
  );
  qualityCatalog.textContent = 'Loading';
  qualityInstrument.textContent = 'Verification pending';

  try {
    const result = await loadPublicInstruments(transport, sourceExchange, {
      signal: controller.signal
    });
    if (!isCurrentRequest(revision, controller)) return false;
    catalogs.set(sourceExchange, result.instruments);
    activeController = null;
    renderSelection();
    setControlsLoading(false);
    const activeCount = result.instruments.filter((instrument) => instrument.active).length;
    setStatus(
      'loaded',
      'Instrument catalog loaded',
      `${activeCount} active USDT contract${activeCount === 1 ? '' : 's'} verified from a public metadata response.`
    );
    selectionSummary.textContent =
      'Select an active verified instrument, then load historical candles.';
    summaryNote.textContent =
      'Instrument metadata is in memory for this source only. No account or trading connection exists.';
    live.textContent = 'Public instrument catalog loaded.';
    return true;
  } catch (error) {
    if (!isCurrentRequest(revision, controller)) return false;
    activeController = null;
    setControlsLoading(false);
    if (error instanceof Error && error.name === 'AbortError') {
      setStatus(
        'ready',
        'Instrument catalog cancelled',
        'No public instrument metadata was loaded.'
      );
      qualityCatalog.textContent = 'Not loaded';
      qualityInstrument.textContent = 'Verification required';
      live.textContent = 'Public instrument catalog request cancelled.';
      return false;
    }
    renderCatalogError(`Public instrument request failed. ${errorMessage(error)}`);
    return false;
  }
}

/** @param {boolean} loadEarlier */
async function loadHistory(loadEarlier = false) {
  const normalizedInstrument = normalizeInstrument(instrumentInput.value);
  if (!normalizedInstrument)
    return renderError('Enter an instrument such as BTC-USDT-PERP before loading data.');
  if (!transport)
    return renderError(
      'This browser cannot make public market-data requests because fetch is unavailable.'
    );

  if (selection.normalizedInstrument !== normalizedInstrument) {
    selection = { ...selection, normalizedInstrument };
    history = null;
    renderSelection();
  }
  const verifiedInstrument = selectedInstrument();
  if (!catalogs.has(selection.exchange)) {
    return renderCatalogRequired('Load instruments before requesting historical candles.');
  }
  if (!verifiedInstrument?.active) {
    return renderCatalogRequired(
      verifiedInstrument
        ? 'The selected instrument is inactive and cannot load historical candles.'
        : 'The selected instrument is not in the verified public catalog.'
    );
  }

  stopStream();
  chartDataOrigin = 'historical_rest';

  const existingHistory = history;
  const previousCursor = loadEarlier ? existingHistory?.previousCursor : null;
  if (loadEarlier && !previousCursor) return;

  selection = { ...selection, normalizedInstrument };
  const revision = ++requestRevision;
  const controller = new AbortController();
  activeController?.abort();
  activeController = controller;
  renderSelection();
  renderLoadingChart();
  setControlsLoading(true);
  setStatus(
    'loading',
    loadEarlier ? 'Loading earlier history' : 'Loading historical data',
    loadEarlier
      ? 'Requesting candles older than the current earliest candle. Press Escape to cancel.'
      : 'Requesting one public candle page. Press Escape to cancel.'
  );
  qualitySource.textContent = EXCHANGES[selection.exchange].sourceId;
  qualityRequest.textContent = 'GET pending';
  qualityCandles.textContent = 'Loading';
  qualityLatest.textContent = 'Loading';
  qualityState.textContent = 'Waiting for response';

  const requestSelection = { ...selection };
  try {
    const result = await loadHistoricalCandles(transport, requestSelection.exchange, {
      normalizedInstrument: requestSelection.normalizedInstrument,
      timeframe: requestSelection.timeframe,
      limit: 120,
      signal: controller.signal,
      beforeOpenTimeUtcMs: previousCursor?.beforeOpenTimeUtcMs
    });
    if (!isCurrentRequest(revision, controller)) return;
    activeController = null;
    setControlsLoading(false);
    if (loadEarlier && existingHistory && result.sourceCandles.length === 0) {
      history = {
        ...existingHistory,
        providerRequest: result.providerRequest,
        previousCursor: null
      };
      renderLoadedChart(history.candles, history.issues);
      renderQuality(history);
      setStatus(
        'loaded',
        'No earlier history returned',
        'The provider returned no candles before the current range.'
      );
      selectionSummary.textContent = 'The earliest available historical page has been reached.';
      summaryNote.textContent = 'Loaded history remains in memory for this selection only.';
      live.textContent = 'No earlier historical candles returned.';
      return;
    }
    if (loadEarlier && existingHistory) {
      const merged = reconcileCandleUpdates(existingHistory.sourceCandles, result.sourceCandles);
      history = {
        ...result,
        sourceCandles: merged.candles,
        candles: displayCandlesFromSource(merged.candles),
        issues: merged.issues,
        pages: existingHistory.pages + 1
      };
    } else {
      history = { ...result, pages: 1 };
    }
    setControlsLoading(false);
    renderLoadedChart(history.candles, history.issues);
    renderQuality(history);
    setStatus(
      'loaded',
      loadEarlier ? 'Earlier history loaded' : 'Historical page loaded',
      `${history.candles.length} displayable candle${history.candles.length === 1 ? '' : 's'} across ${history.pages} public REST page${history.pages === 1 ? '' : 's'}.`
    );
    selectionSummary.textContent = `${history.candles.length} historical candle${history.candles.length === 1 ? '' : 's'} loaded. Source and quality details are shown below.`;
    summaryNote.textContent =
      'Historical REST page loaded manually. No live stream, execution, account, or paper-trading connection.';
    live.textContent = 'Historical market data loaded.';
  } catch (error) {
    if (!isCurrentRequest(revision, controller)) return;
    activeController = null;
    setControlsLoading(false);
    if (error instanceof Error && error.name === 'AbortError') {
      if (existingHistory) {
        renderLoadedChart(existingHistory.candles, existingHistory.issues);
        renderQuality(existingHistory);
        setStatus(
          'ready',
          'Earlier history cancelled',
          'Existing historical candles remain available.'
        );
        selectionSummary.textContent =
          'Earlier history loading was cancelled. Existing candles remain in the chart.';
      } else {
        renderEmptyChart();
        renderReady('Historical request cancelled. No data was loaded.');
        qualityRequest.textContent = 'Cancelled';
        qualityCandles.textContent = 'Not loaded';
        qualityLatest.textContent = 'Not available';
        qualityState.textContent = 'Cancelled';
      }
      live.textContent = 'Historical request cancelled.';
      return;
    }
    renderError(`Historical request failed. ${errorMessage(error)}`, Boolean(existingHistory));
  }
}

function toggleStream() {
  if (streamSubscription) {
    stopStream();
    setStatus(
      'loaded',
      'Public updates disconnected',
      'Historical REST candles remain available without a live stream.'
    );
    return;
  }
  if (!candleStream || !history || !selectedInstrument()?.active) return;

  const session = ++streamSessionRevision;
  const requestSelection = { ...selection };
  const request = buildPublicCandleStreamRequest(requestSelection.exchange, requestSelection);
  streamState = 'Connecting';
  streamIsLive = false;
  streamLastUpdateUtcMs = null;
  streamConnectedUtcMs = null;
  streamNeedsCatchUp = false;
  streamRecoveryCount = 0;
  streamRecoverySummary = 'No recovery needed';
  streamLastIssueUtcMs = null;
  streamIssueResolvedUtcMs = null;
  renderStreamState();
  setStatus(
    'loading',
    'Connecting public updates',
    'Opening a public candle stream for the verified selected source.'
  );
  streamSubscription = candleStream.subscribe(request, {
    onState: (state, details) => {
      if (session !== streamSessionRevision) return;
      handleStreamState(state, details, session, requestSelection);
    },
    onMessage: (message) => {
      if (
        session !== streamSessionRevision ||
        !history ||
        requestSelection.exchange !== selection.exchange
      ) {
        return;
      }
      try {
        const updates = parsePublicCandleStreamMessage(requestSelection.exchange, message, {
          normalizedInstrument: requestSelection.normalizedInstrument,
          timeframe: request.sourceTimeframe
        });
        if (updates.length === 0) return;
        const merged = reconcileCandleUpdates(history.sourceCandles, updates);
        history = {
          ...history,
          sourceCandles: merged.candles,
          candles: displayCandlesFromSource(merged.candles),
          issues: merged.issues
        };
        streamLastUpdateUtcMs = Date.now();
        streamState = 'Live public updates';
        chartDataOrigin = 'public_stream';
        if (streamLastIssueUtcMs && !streamIssueResolvedUtcMs) {
          streamIssueResolvedUtcMs = streamLastUpdateUtcMs;
          setStatus(
            'loaded',
            'Public updates resumed',
            'A valid public candle update arrived after the rejected payload.'
          );
        }
        renderLoadedChart(history.candles, history.issues);
        renderQuality(history);
        renderStreamState();
        live.textContent = 'Public candle update received.';
      } catch (error) {
        streamLastIssueUtcMs = Date.now();
        streamIssueResolvedUtcMs = null;
        if (streamIsLive) streamState = 'Live public updates';
        renderStreamState();
        setStatus('error', 'Public update rejected', errorMessage(error));
        live.textContent = 'Public candle update rejected.';
      }
    },
    onError: () => {
      streamState = 'Stream error; waiting for close';
      renderStreamState();
    }
  });
  setControlsLoading(false);
}

function stopStream() {
  streamSessionRevision += 1;
  stopStreamWatchdog();
  streamRecoveryController?.abort();
  streamRecoveryController = null;
  streamNeedsCatchUp = false;
  streamIsLive = false;
  streamConnectedUtcMs = null;
  if (!streamSubscription) {
    streamState = 'Not connected';
    streamLastUpdateUtcMs = null;
    streamRecoverySummary = 'Not required';
    streamLastIssueUtcMs = null;
    streamIssueResolvedUtcMs = null;
    renderStreamState();
    return;
  }
  const subscription = streamSubscription;
  streamSubscription = null;
  subscription.close();
  streamState = 'Not connected';
  streamLastUpdateUtcMs = null;
  streamRecoverySummary = 'Not required';
  streamLastIssueUtcMs = null;
  streamIssueResolvedUtcMs = null;
  renderStreamState();
  setControlsLoading(false);
}

/**
 * @param {'connecting' | 'live' | 'stale' | 'reconnecting' | 'failed' | 'closed'} state
 * @param {{ delayMs?: number, reconnected?: boolean } | undefined} details
 * @param {number} session
 * @param {Selection} requestSelection
 */
function handleStreamState(state, details, session, requestSelection) {
  if (state === 'connecting') {
    streamIsLive = false;
    streamState = 'Connecting';
    setStatus(
      'loading',
      'Connecting public updates',
      'Opening a public candle stream for the verified selected source.'
    );
  } else if (state === 'live') {
    streamIsLive = true;
    streamState = 'Live public updates';
    streamConnectedUtcMs = Date.now();
    startStreamWatchdog(session);
    setStatus(
      'loaded',
      'Public updates connected',
      'Historical candles are receiving source-identical public stream updates.'
    );
    if (details?.reconnected || streamNeedsCatchUp) {
      streamNeedsCatchUp = false;
      streamRecoverySummary = 'Reconciling recent public REST history';
      recoverRecentHistory(session, requestSelection);
    }
  } else if (state === 'stale') {
    streamIsLive = false;
    streamState = 'Stream stale';
    streamNeedsCatchUp = true;
    streamRecoverySummary = 'Waiting to reconnect';
    setStatus(
      'ready',
      'Public updates stale',
      'The public stream closed. Existing historical candles remain available.'
    );
  } else if (state === 'reconnecting') {
    streamIsLive = false;
    streamState = `Reconnecting${details?.delayMs ? ` in ${Math.round(details.delayMs / 1000)}s` : ''}`;
    streamRecoverySummary = 'Reconnecting public stream';
    setStatus(
      'ready',
      'Reconnecting public updates',
      'Existing historical candles remain available while the public stream reconnects.'
    );
  } else if (state === 'failed') {
    streamSubscription = null;
    stopStreamWatchdog();
    streamIsLive = false;
    streamState = 'Reconnect failed';
    streamRecoverySummary = 'Reconnect attempts exhausted';
    setStatus(
      'error',
      'Public updates failed',
      'The public stream exhausted its reconnect attempts. Historical candles remain available.'
    );
  } else if (state === 'closed') {
    streamIsLive = false;
    streamState = 'Not connected';
  }
  renderStreamState();
  setControlsLoading(false);
}

function renderStreamState() {
  streamStateElement.textContent = streamState;
  streamConnected.textContent = streamConnectedUtcMs
    ? formatUtc(streamConnectedUtcMs)
    : 'Not available';
  streamLastUpdate.textContent = streamLastUpdateUtcMs
    ? formatUtc(streamLastUpdateUtcMs)
    : 'Not available';
  streamFreshness.textContent = streamFreshnessLabel();
  streamRecovery.textContent = streamRecoverySummary;
  streamLastIssue.textContent = streamLastIssueLabel();
  renderMobileDiagnostics();
}

/** @param {number} session */
function startStreamWatchdog(session) {
  stopStreamWatchdog();
  streamWatchdog = setInterval(() => {
    if (session !== streamSessionRevision || !streamSubscription) {
      stopStreamWatchdog();
      return;
    }
    if (!streamIsLive) return;
    const lastActivityUtcMs = streamLastUpdateUtcMs ?? streamConnectedUtcMs;
    if (!lastActivityUtcMs || Date.now() - lastActivityUtcMs < STREAM_STALE_AFTER_MS) {
      renderStreamState();
      return;
    }
    streamNeedsCatchUp = true;
    streamIsLive = false;
    streamState = 'Stream stale';
    streamRecoverySummary = 'Watchdog requested reconnect';
    renderStreamState();
    setStatus(
      'ready',
      'Public updates stale',
      'No public candle update arrived within the freshness window. Reconnecting now.'
    );
    streamSubscription.reconnect();
  }, STREAM_WATCHDOG_INTERVAL_MS);
}

function stopStreamWatchdog() {
  if (streamWatchdog === null) return;
  clearInterval(streamWatchdog);
  streamWatchdog = null;
}

/** @param {number} session @param {Selection} requestSelection */
async function recoverRecentHistory(session, requestSelection) {
  if (!history || !transport || streamRecoveryController) return;
  const controller = new AbortController();
  streamRecoveryController = controller;
  setStatus(
    'loading',
    'Reconciling public updates',
    'Fetching one recent public REST page to reconcile updates missed during recovery.'
  );
  try {
    const result = await loadHistoricalCandles(transport, requestSelection.exchange, {
      normalizedInstrument: requestSelection.normalizedInstrument,
      timeframe: requestSelection.timeframe,
      limit: 120,
      signal: controller.signal
    });
    if (
      session !== streamSessionRevision ||
      requestSelection.exchange !== selection.exchange ||
      requestSelection.normalizedInstrument !== selection.normalizedInstrument ||
      requestSelection.timeframe !== selection.timeframe ||
      !history
    ) {
      return;
    }
    const merged = reconcileCandleUpdates(history.sourceCandles, result.sourceCandles);
    history = {
      ...history,
      providerRequest: result.providerRequest,
      sourceCandles: merged.candles,
      candles: displayCandlesFromSource(merged.candles),
      issues: merged.issues
    };
    chartDataOrigin = 'reconciled_rest';
    renderLoadedChart(history.candles, history.issues);
    renderQuality(history);
    streamRecoveryCount += 1;
    streamRecoverySummary = `Recovery ${streamRecoveryCount} completed at ${formatUtc(Date.now())}`;
    renderStreamState();
    setStatus(
      'loaded',
      'Public updates recovered',
      'Recent public REST history reconciled after stream recovery.'
    );
    selectionSummary.textContent =
      'Public stream recovery reconciled the recent source candle page.';
    live.textContent = 'Public stream recovery completed.';
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') return;
    if (session !== streamSessionRevision) return;
    streamRecoverySummary = `Recovery failed at ${formatUtc(Date.now())}`;
    renderStreamState();
    setStatus(
      'error',
      'Public recovery failed',
      `The stream is connected, but recent REST reconciliation failed. ${errorMessage(error)}`
    );
    live.textContent = 'Public stream recovery failed.';
  } finally {
    if (streamRecoveryController === controller) streamRecoveryController = null;
  }
}

function streamFreshnessLabel() {
  if (!streamSubscription) return 'Not available';
  const lastActivityUtcMs = streamLastUpdateUtcMs ?? streamConnectedUtcMs;
  if (!lastActivityUtcMs) return 'Awaiting connection';
  if (!streamLastUpdateUtcMs && streamIsLive) return 'Awaiting first candle update';
  const age = formatElapsed(Date.now() - lastActivityUtcMs);
  if (streamIsLive) return `Fresh · ${age} ago`;
  if (streamState === 'Stream stale') return `Stale · ${age} since activity`;
  if (streamState.startsWith('Reconnecting')) return `Recovering · ${age} since activity`;
  return 'Not available';
}

function streamLastIssueLabel() {
  if (!streamLastIssueUtcMs) return 'None';
  const rejectedAt = formatUtc(streamLastIssueUtcMs);
  return streamIssueResolvedUtcMs
    ? `Rejected ${rejectedAt}; valid update ${formatUtc(streamIssueResolvedUtcMs)}`
    : `Rejected ${rejectedAt}; awaiting valid update`;
}

/** @param {Candle[]} sourceCandles */
function displayCandlesFromSource(sourceCandles) {
  if (sourceCandles.length === 0 || sourceCandles[0].timeframe === selection.timeframe) {
    return sourceCandles;
  }
  return aggregateCandles(
    sourceCandles.filter((candle) => candle.isComplete),
    selection.timeframe
  );
}

/** @param {number} revision @param {AbortController} controller */
function isCurrentRequest(revision, controller) {
  return revision === requestRevision && activeController === controller;
}

/** @param {{ candles: Array<{ openTimeUtcMs: number, close: string, dataSourceId: string, isComplete: boolean }>, issues: CandleQualityIssue[], providerRequest: { url: string } }} result */
function renderQuality(result) {
  const latest = result.candles[result.candles.length - 1];
  const requestUrl = new URL(result.providerRequest.url);
  qualitySource.textContent = latest?.dataSourceId ?? EXCHANGES[selection.exchange].sourceId;
  qualityTimeframe.textContent = describeTimeframeProvenance(
    selection.exchange,
    selection.timeframe
  );
  qualityRequest.textContent = `GET ${requestUrl.pathname}`;
  qualityCandles.textContent = `${result.candles.length} loaded`;
  qualityLatest.textContent = latest
    ? `${formatUtc(latest.openTimeUtcMs)} · ${latest.isComplete ? 'Complete' : 'Incomplete'}`
    : 'No displayable candle';
  const issueTypes = [...new Set(result.issues.map((issue) => issue.type))];
  qualityState.textContent = result.issues.length
    ? `${result.issues.length} issue${result.issues.length === 1 ? '' : 's'}: ${issueTypes.join(', ')}`
    : 'No issues reported';
  renderQualityIssues(result.issues);
  renderMobileDiagnostics();
}

/** @param {CandleQualityIssue[]} issues */
function renderQualityIssues(issues) {
  qualityIssues.replaceChildren();
  qualityIssues.dataset.hasIssues = String(issues.length > 0);
  if (issues.length === 0) {
    const item = document.createElement('li');
    item.textContent = 'No quality issues reported.';
    qualityIssues.append(item);
    return;
  }
  for (const issue of issues) {
    const item = document.createElement('li');
    item.textContent = describeQualityIssue(issue);
    qualityIssues.append(item);
  }
}

/** @param {CandleQualityIssue} issue */
function describeQualityIssue(issue) {
  if (issue.type === 'gap' && issue.fromUtcMs !== undefined && issue.toUtcMs !== undefined) {
    return `Missing candles from ${formatUtc(issue.fromUtcMs)} to ${formatUtc(issue.toUtcMs - 1)}. Inspect the missing UTC range before research.`;
  }
  if (issue.type === 'provider_disagreement' && issue.openTimeUtcMs !== undefined) {
    return `Provider disagreement at ${formatUtc(issue.openTimeUtcMs)}. The existing completed candle was retained.`;
  }
  if (issue.type === 'duplicate_conflict' && issue.openTimeUtcMs !== undefined) {
    return `Conflicting duplicate at ${formatUtc(issue.openTimeUtcMs)}. The first public candle was retained.`;
  }
  if (issue.type === 'duplicate' && issue.openTimeUtcMs !== undefined) {
    return `Duplicate candle at ${formatUtc(issue.openTimeUtcMs)} was deduplicated.`;
  }
  if (issue.type === 'out_of_order' && issue.openTimeUtcMs !== undefined) {
    return `Out-of-order candle at ${formatUtc(issue.openTimeUtcMs)} was sorted before display.`;
  }
  if (issue.type === 'invalid_ohlcv' && issue.openTimeUtcMs !== undefined) {
    return `Invalid OHLCV at ${formatUtc(issue.openTimeUtcMs)} (${issue.reason ?? 'unknown'}). It was not plotted; inspect the provider values before research.`;
  }
  if (issue.type === 'timestamp_misaligned' && issue.openTimeUtcMs !== undefined) {
    return `Candle at ${formatUtc(issue.openTimeUtcMs)} is not aligned to the ${issue.timeframe ?? 'selected'} UTC boundary.`;
  }
  return `Quality issue reported: ${issue.type}. Inspect the public source before research.`;
}

/** @param {'ready' | 'loading' | 'loaded' | 'error'} state @param {string} label @param {string} message */
function setStatus(state, label, message) {
  dataStatus.dataset.state = state;
  dataStateLabel.textContent = label;
  dataStatusMessage.textContent = message;
  renderMobileDiagnostics();
}

function renderMobileDiagnostics() {
  const source = EXCHANGES[selection.exchange];
  /** @type {Record<string, string>} */
  const mobileState = {
    ready: 'Ready',
    loading: 'Loading',
    loaded: 'Loaded',
    error: 'Attention'
  };
  mobileDiagnosticsState.textContent = mobileState[dataStatus.dataset.state ?? 'ready'] ?? 'Ready';
  mobileDiagnosticsSelection.textContent = `${source.label} · ${selection.normalizedInstrument} · ${selection.timeframe}`;
  mobileDiagnosticsCandles.textContent = chartSummaryCount.textContent;
  mobileDiagnosticsOrigin.textContent = chartSummaryOrigin.textContent;
  mobileDiagnosticsGaps.textContent = chartSummaryGaps.textContent;
  mobileDiagnosticsMarkers.textContent = chartSummaryMarkers.textContent;
  mobileDiagnosticsTimeframe.textContent = history
    ? describeTimeframeProvenance(selection.exchange, selection.timeframe)
    : 'Not loaded';
  mobileDiagnosticsQuality.textContent = qualityState.textContent;
  mobileDiagnosticsStream.textContent = streamState;
}

/** @param {string} message */
function renderReady(message) {
  const catalogLoaded = catalogs.has(selection.exchange);
  setStatus('ready', catalogLoaded ? 'Ready to load' : 'Ready to verify', message);
  selectionSummary.textContent = catalogLoaded
    ? 'Choose a verified active instrument and supported timeframe, then load historical data.'
    : 'Choose Verify and load to verify the public catalog and load historical candles.';
  summaryNote.textContent = catalogLoaded
    ? 'Public historical REST data only. No live feed, execution, account, or paper-trading connection.'
    : 'Verify and load makes one user-triggered public catalog request, then one public historical request.';
  qualitySource.textContent = 'Not loaded';
  qualityTimeframe.textContent = 'Not loaded';
  qualityRequest.textContent = 'Not sent';
  qualityCandles.textContent = 'Not loaded';
  qualityLatest.textContent = 'Not available';
  qualityState.textContent = 'Not available';
  renderQualityIssues([]);
  renderCatalogState();
  renderMobileDiagnostics();
}

function renderCatalogState() {
  const catalog = catalogs.get(selection.exchange);
  const instrument = selectedInstrument();
  if (!catalog) {
    qualityCatalog.textContent = 'Not loaded';
    qualityInstrument.textContent = 'Verification required';
    return;
  }
  const activeCount = catalog.filter((candidate) => candidate.active).length;
  qualityCatalog.textContent = `${activeCount} active / ${catalog.length} total`;
  qualityInstrument.textContent = instrument
    ? `${instrument.active ? 'Active' : 'Inactive'} · tick ${instrument.tickSize}`
    : 'Not listed';
}

/** @returns {PublicInstrument | undefined} */
function selectedInstrument() {
  return catalogs
    .get(selection.exchange)
    ?.find((instrument) => instrument.normalizedId === selection.normalizedInstrument);
}

/** @param {string} message */
function renderCatalogRequired(message) {
  setStatus('ready', 'Instrument verification required', message);
  renderEmptyChart();
  renderCatalogState();
  selectionSummary.textContent = message;
  summaryNote.textContent =
    'Historical candles load only for an active instrument from the selected public catalog.';
  live.textContent = 'Instrument verification required before loading historical data.';
}

/** @param {string} message */
function renderCatalogError(message) {
  activeController = null;
  setControlsLoading(false);
  setStatus('error', 'Instrument catalog failed', message);
  qualityCatalog.textContent = 'Failed';
  qualityInstrument.textContent = 'Verification unavailable';
  selectionSummary.textContent =
    'Historical loading remains disabled until the public instrument catalog is available.';
  summaryNote.textContent =
    'No instrument metadata was loaded. Retry Load instruments to verify the selection.';
  live.textContent = 'Public instrument catalog request failed.';
}

/** @param {string} message @param {boolean} retainHistory */
function renderError(message, retainHistory = false) {
  activeController = null;
  setControlsLoading(false);
  setStatus('error', 'Historical request failed', message);
  if (retainHistory && history) {
    renderLoadedChart(history.candles, history.issues);
    renderQuality(history);
    qualityRequest.textContent = 'Earlier page failed';
    selectionSummary.textContent =
      'Existing historical candles remain available. Retry Load earlier to request the missing page.';
    summaryNote.textContent =
      'The earlier-page failure remains visible until a request succeeds or the selection changes.';
    live.textContent = 'Earlier historical page request failed.';
    return;
  }
  chartCanvas.setAttribute('aria-label', 'Historical market-data request failed');
  chartContent.innerHTML =
    '<div class="chart-empty-state error-state"><strong>Historical data unavailable</strong><span id="chart-error-message"></span><button type="button" class="retry-button" id="retry-button">Retry public request</button></div>';
  element('#chart-error-message', HTMLElement).textContent = message;
  element('#retry-button', HTMLButtonElement).addEventListener('click', () => loadHistory());
  qualityRequest.textContent = 'Failed';
  qualityCandles.textContent = 'Not loaded';
  qualityLatest.textContent = 'Not available';
  qualityState.textContent = 'Request failed';
  renderQualityIssues([]);
  renderChartSummary();
  selectionSummary.textContent =
    'The failure remains visible here until a request succeeds or the selection changes.';
  summaryNote.textContent =
    'No market data was loaded. Retry sends one public historical REST request.';
  live.textContent = 'Historical market-data request failed.';
}

function renderEmptyChart() {
  chartCanvas.setAttribute('aria-label', 'No historical candles loaded');
  const instruction = catalogs.has(selection.exchange)
    ? 'Select a verified active instrument and timeframe, then choose Load history.'
    : 'Select a source and instrument, then choose Verify and load.';
  chartContent.innerHTML = `<div class="chart-empty-state"><strong>No historical candles loaded</strong><span>${instruction}</span><small>Manual public REST requests only. No live feed is connected.</small></div>`;
  renderChartSummary();
}

function renderLoadingChart() {
  chartCanvas.setAttribute('aria-label', 'Historical candles loading');
  chartContent.innerHTML =
    '<div class="chart-loading" aria-hidden="true"><span class="loading-line line-wide"></span><span class="loading-line line-mid"></span><span class="loading-line line-short"></span><span class="loading-grid"></span></div>';
  renderChartSummary(null, 'Historical candles are loading.');
}

/** @param {Array<{ openTimeUtcMs: number, closeTimeUtcMs: number, open: string, high: string, low: string, close: string, volume: string, isComplete: boolean }>} candles @param {CandleQualityIssue[]} issues */
function renderLoadedChart(candles, issues = []) {
  const plottableCandles = candles.filter(isRenderableCandle);
  if (plottableCandles.length === 0) {
    chartCanvas.setAttribute(
      'aria-label',
      'No displayable candles returned for the selected historical page'
    );
    chartContent.innerHTML =
      '<div class="chart-empty-state"><strong>No plottable candles returned</strong><span>The response did not contain valid OHLC values for this view.</span><small>Inspect the data-quality panel before changing the request.</small></div>';
    renderChartSummary(
      null,
      'No valid OHLC candles are available to display. Inspect data quality details.'
    );
    return;
  }
  const first = plottableCandles[0];
  const middle = plottableCandles[Math.floor(plottableCandles.length / 2)];
  const last = plottableCandles[plottableCandles.length - 1];
  const plotWidth = 940;
  const chartTimeRangeMs = Math.max(last.closeTimeUtcMs - first.openTimeUtcMs + 1, 1);
  const shortestCandleDurationMs = Math.min(
    ...plottableCandles.map((candle) => candle.closeTimeUtcMs - candle.openTimeUtcMs + 1)
  );
  /** @param {{ openTimeUtcMs: number, closeTimeUtcMs: number }} candle */
  const xFor = (candle) =>
    ((candle.openTimeUtcMs +
      (candle.closeTimeUtcMs - candle.openTimeUtcMs + 1) / 2 -
      first.openTimeUtcMs) /
      chartTimeRangeMs) *
    plotWidth;
  /** @type {Array<{ fromUtcMs: number, toUtcMs: number }>} */
  const gaps = [];
  for (let index = 1; index < plottableCandles.length; index += 1) {
    const previous = plottableCandles[index - 1];
    const current = plottableCandles[index];
    if (current.openTimeUtcMs > previous.closeTimeUtcMs + 1) {
      gaps.push({ fromUtcMs: previous.closeTimeUtcMs + 1, toUtcMs: current.openTimeUtcMs });
    }
  }
  const markerIssues = chartMarkerIssues(issues);
  const values = plottableCandles.flatMap((candle) => [Number(candle.high), Number(candle.low)]);
  const minimum = Math.min(...values);
  const maximum = Math.max(...values);
  const range = Math.max(maximum - minimum, Math.abs(maximum) * 0.002, 1);
  const lower = minimum - range * 0.08;
  const upper = maximum + range * 0.08;
  const pricePlotTop = 12;
  const pricePlotHeight = 370;
  const volumeTop = 410;
  const volumeBottom = 490;
  const volumePlotHeight = volumeBottom - volumeTop;
  const candleWidth = Math.max(
    2,
    Math.min(12, ((shortestCandleDurationMs / chartTimeRangeMs) * plotWidth) / 1.7)
  );
  /** @param {number} value */
  const y = (value) => pricePlotTop + ((upper - value) / (upper - lower)) * pricePlotHeight;
  const grid = Array.from({ length: 6 }, (_, index) => {
    const price = upper - ((upper - lower) * index) / 5;
    const lineY = pricePlotTop + (pricePlotHeight * index) / 5;
    return `<line x1="0" y1="${lineY}" x2="940" y2="${lineY}"/><text x="948" y="${lineY + 4}">${formatPrice(price)}</text>`;
  }).join('');
  const marks = plottableCandles
    .map((candle) => {
      const x = xFor(candle);
      const open = Number(candle.open);
      const close = Number(candle.close);
      const top = Math.min(y(open), y(close));
      const direction = close >= open ? 'up' : 'down';
      return `<g class="candle ${direction}${candle.isComplete ? '' : ' incomplete'}"><line x1="${x}" y1="${y(Number(candle.high))}" x2="${x}" y2="${y(Number(candle.low))}"/><rect x="${x - candleWidth / 2}" y="${top}" width="${candleWidth}" height="${Math.max(2, Math.abs(y(open) - y(close)))}"/></g>`;
    })
    .join('');
  const maximumVolume = Math.max(...plottableCandles.map((candle) => Number(candle.volume)), 1);
  const volumeBars = plottableCandles
    .map((candle) => {
      const x = xFor(candle);
      const volume = Number(candle.volume);
      const height = (volume / maximumVolume) * volumePlotHeight;
      const direction = Number(candle.close) >= Number(candle.open) ? 'up' : 'down';
      return `<rect class="volume-bar ${direction}" x="${x - candleWidth / 2}" y="${volumeBottom - height}" width="${candleWidth}" height="${height}"/>`;
    })
    .join('');
  const gapMarkers = gaps
    .map((gap) => {
      const left = ((gap.fromUtcMs - first.openTimeUtcMs) / chartTimeRangeMs) * plotWidth;
      const right = ((gap.toUtcMs - first.openTimeUtcMs) / chartTimeRangeMs) * plotWidth;
      const width = right - left;
      const label =
        width >= 90
          ? `<text class="chart-gap-label" x="${left + width / 2}" y="${pricePlotTop + 18}">MISSING UTC DATA</text>`
          : '';
      return `<g class="chart-gap"><rect x="${left}" y="${pricePlotTop}" width="${width}" height="${volumeBottom - pricePlotTop}"/>${label}</g>`;
    })
    .join('');
  const qualityMarkers = markerIssues
    .map((issue, index) => {
      const rawX =
        ((issue.openTimeUtcMs + shortestCandleDurationMs / 2 - first.openTimeUtcMs) /
          chartTimeRangeMs) *
        plotWidth;
      const x = Math.min(plotWidth - 7, Math.max(7, rawX));
      const y = pricePlotTop + 20 + (index % 3) * 16;
      return `<g class="quality-marker quality-marker-${issue.type}" data-quality-type="${issue.type}"><circle cx="${x}" cy="${y}" r="6"/><text x="${x}" y="${y + 3}">!</text></g>`;
    })
    .join('');
  const gapDescription = gaps.length
    ? ` with ${gaps.length} visible time gap${gaps.length === 1 ? '' : 's'}`
    : '';
  chartCanvas.setAttribute(
    'aria-label',
    `${plottableCandles.length} displayed ${selection.timeframe} candles${gapDescription} for ${selection.normalizedInstrument} from ${EXCHANGES[selection.exchange].label}. ${chartDataOriginLabel()}`
  );
  chartContent.innerHTML = `<div class="price-readout"><b>${formatPrice(Number(last.close))}</b><span>${last.isComplete ? 'Latest candle complete' : 'Latest candle incomplete'} · ${chartDataOriginLabel()}</span></div><svg viewBox="0 0 1000 520" preserveAspectRatio="none" aria-hidden="true" class="chart-svg"><g class="grid-lines">${grid}</g>${gapMarkers}<line class="volume-divider" x1="0" y1="${volumeTop - 10}" x2="940" y2="${volumeTop - 10}"/><text class="volume-label" x="0" y="${volumeTop - 18}">PUBLIC VOLUME</text><g class="volume-bars">${volumeBars}</g><g>${marks}</g>${qualityMarkers}<line class="last-price" x1="0" y1="${y(Number(last.close))}" x2="940" y2="${y(Number(last.close))}"/></svg><div class="time-axis"><span>${formatUtc(first.openTimeUtcMs)}</span><span>${formatTime(middle.openTimeUtcMs)}</span><span>${formatTime(last.openTimeUtcMs)}</span></div><div class="chart-legend"><span><i class="legend-candle"></i> Historical candles</span><span><i class="legend-line"></i> Last close</span><span>UTC</span></div>`;
  renderChartSummary(plottableCandles, undefined, gaps, markerIssues);
}

function chartDataOriginLabel() {
  if (chartDataOrigin === 'public_stream') return 'Public stream update';
  if (chartDataOrigin === 'reconciled_rest') return 'Public REST reconciliation';
  return 'Historical public REST page';
}

/** @param {Array<{ openTimeUtcMs: number, open: string, high: string, low: string, close: string, volume: string, isComplete: boolean }> | null} candles @param {string} unavailableMessage @param {Array<{ fromUtcMs: number, toUtcMs: number }>} gaps @param {Array<CandleQualityIssue & { openTimeUtcMs: number }>} markerIssues */
function renderChartSummary(
  candles = null,
  unavailableMessage = 'No historical candles are loaded.',
  gaps = [],
  markerIssues = []
) {
  if (!candles || candles.length === 0) {
    chartSummaryCount.textContent = 'Not loaded';
    chartSummaryOrigin.textContent = 'Not available';
    chartSummaryWindow.textContent = 'Not available';
    chartSummaryGaps.textContent = 'Not available';
    chartSummaryMarkers.textContent = 'Not available';
    chartSummaryRange.textContent = 'Not available';
    chartSummaryVolume.textContent = 'Not available';
    chartSummaryLatest.textContent = 'Not available';
    chartA11ySummary.textContent = unavailableMessage;
    renderMobileDiagnostics();
    return;
  }
  const first = candles[0];
  const latest = candles[candles.length - 1];
  const low = Math.min(...candles.map((candle) => Number(candle.low)));
  const high = Math.max(...candles.map((candle) => Number(candle.high)));
  const maximumVolume = Math.max(...candles.map((candle) => Number(candle.volume)));
  const latestOhlcv = `O ${formatPrice(Number(latest.open))} H ${formatPrice(Number(latest.high))} L ${formatPrice(Number(latest.low))} C ${formatPrice(Number(latest.close))} V ${formatQuantity(latest.volume)}`;
  chartSummaryCount.textContent = `${candles.length} displayed`;
  chartSummaryOrigin.textContent = chartDataOriginLabel();
  chartSummaryWindow.textContent = `${formatUtc(first.openTimeUtcMs)} to ${formatUtc(latest.openTimeUtcMs)}`;
  chartSummaryGaps.textContent = gaps.length
    ? `${gaps.length} missing interval${gaps.length === 1 ? '' : 's'}`
    : 'No gaps detected';
  chartSummaryMarkers.textContent = markerIssues.length
    ? `${markerIssues.length} source-quality marker${markerIssues.length === 1 ? '' : 's'}`
    : 'No source-quality markers';
  chartSummaryRange.textContent = `${formatPrice(low)} to ${formatPrice(high)}`;
  chartSummaryVolume.textContent = `Latest ${formatQuantity(latest.volume)} · Peak ${formatQuantity(String(maximumVolume))}`;
  chartSummaryLatest.textContent = latestOhlcv;
  const gapSummary = gaps.length
    ? `${gaps.length} missing UTC interval${gaps.length === 1 ? ' is' : 's are'} visible in the chart.`
    : 'No UTC gaps are visible in the chart.';
  const markerSummary = markerIssues.length
    ? `${markerIssues.length} source-quality marker${markerIssues.length === 1 ? ' is' : 's are'} visible at affected candle times.`
    : 'No source-quality markers are visible in the chart.';
  chartA11ySummary.textContent = `${candles.length} displayed ${selection.timeframe} candles for ${selection.normalizedInstrument} from ${EXCHANGES[selection.exchange].label}. Displayed data origin: ${chartDataOriginLabel()}. ${describeTimeframeProvenance(selection.exchange, selection.timeframe)}. UTC window ${formatUtc(first.openTimeUtcMs)} to ${formatUtc(latest.openTimeUtcMs)}. ${gapSummary} ${markerSummary} Range ${formatPrice(low)} to ${formatPrice(high)}. Public volume ranges up to ${formatQuantity(String(maximumVolume))}; latest volume ${formatQuantity(latest.volume)}. Latest candle ${latest.isComplete ? 'complete' : 'incomplete'}: ${latestOhlcv}.`;
  renderMobileDiagnostics();
}

/** @param {CandleQualityIssue[]} issues @returns {Array<CandleQualityIssue & { openTimeUtcMs: number }>} */
function chartMarkerIssues(issues) {
  const markerTypes = new Set([
    'provider_disagreement',
    'duplicate_conflict',
    'invalid_ohlcv',
    'out_of_order',
    'timestamp_misaligned'
  ]);
  return issues.flatMap((issue) => {
    const openTimeUtcMs = issue.openTimeUtcMs;
    if (
      !markerTypes.has(issue.type) ||
      typeof openTimeUtcMs !== 'number' ||
      !Number.isSafeInteger(openTimeUtcMs)
    ) {
      return [];
    }
    return [{ ...issue, openTimeUtcMs }];
  });
}

/** @param {{ open: string, high: string, low: string, close: string, volume: string }} candle */
function isRenderableCandle(candle) {
  const open = Number(candle.open);
  const high = Number(candle.high);
  const low = Number(candle.low);
  const close = Number(candle.close);
  const volume = Number(candle.volume);
  return (
    [open, high, low, close, volume].every(Number.isFinite) &&
    high >= low &&
    open >= low &&
    open <= high &&
    close >= low &&
    close <= high &&
    volume >= 0
  );
}

/** @param {boolean} loading */
function setControlsLoading(loading) {
  loadInstrumentsButton.disabled = loading;
  loadInstrumentsButton.textContent = loading ? 'Loading catalog' : 'Load instruments';
  const catalogLoaded = catalogs.has(selection.exchange);
  loadButton.disabled = loading || !transport || (catalogLoaded && !selectedInstrument()?.active);
  loadButton.textContent = loading
    ? catalogLoaded
      ? 'Loading history'
      : 'Verifying market'
    : catalogLoaded
      ? 'Load history'
      : 'Verify and load';
  loadEarlierButton.disabled = loading || !history?.previousCursor;
  streamButton.disabled = loading || !candleStream || !history || !selectedInstrument()?.active;
  streamButton.textContent = streamSubscription ? 'Disconnect updates' : 'Connect updates';
  exchangeSelect.disabled = loading;
  instrumentInput.disabled = loading;
  timeframeControls.querySelectorAll('button').forEach((button) => {
    button.disabled = loading;
  });
  watchlistRows.querySelectorAll('button').forEach((button) => {
    button.disabled = loading;
  });
}

/** @param {string} value */
function normalizeInstrument(value) {
  const match = /^([A-Z]+)(?:-|\/)?USDT(?:-PERP|-SWAP)?$/i.exec(value.trim());
  return match ? `${match[1].toUpperCase()}-USDT-PERP` : null;
}

/** @param {string} normalizedInstrument */
function displayInstrument(normalizedInstrument) {
  return normalizedInstrument.replace('-USDT-PERP', ' / USDT');
}

/** @param {number} value */
function formatPrice(value) {
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: value >= 1000 ? 2 : 4 }).format(
    value
  );
}

/** @param {string} value */
function formatQuantity(value) {
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 4 }).format(Number(value));
}

/** @param {number} timestamp */
function formatUtc(timestamp) {
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
    timeZoneName: 'short'
  }).format(timestamp);
}

/** @param {number} timestamp */
function formatTime(timestamp) {
  return new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC'
  }).format(timestamp);
}

/** @param {number} elapsedMs */
function formatElapsed(elapsedMs) {
  const wholeSeconds = Math.max(0, Math.floor(elapsedMs / 1_000));
  if (wholeSeconds < 60) return `${wholeSeconds}s`;
  return `${Math.floor(wholeSeconds / 60)}m`;
}

/** @param {unknown} error */
function errorMessage(error) {
  return error instanceof Error ? error.message : 'Unexpected public market-data error.';
}
