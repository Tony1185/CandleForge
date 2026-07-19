import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const source = readFileSync(new URL('../apps/web/src/main.js', import.meta.url), 'utf8');

describe('read-only workstation shell', () => {
  it('marks unavailable controls as disabled', () => {
    expect(source).toContain('Indicators unavailable</button>');
    expect(source).toContain('Save unavailable</button>');
    expect(source).toContain('disabled>+</button>');
    expect(source).toContain('Undo unavailable until drawings are implemented');
  });

  it('does not request public metadata or candles until the user triggers an explicit action', () => {
    expect(source).toContain(
      'No request sent. Choose Verify and load to verify the selected source and load history.'
    );
    expect(source).toContain('Verify and load');
    expect(source).toContain('Load instruments');
    expect(source).toContain('Load history');
    expect(source).toContain('loadInstrumentsButton.addEventListener');
    expect(source).toContain('loadButton.addEventListener');
    expect(source).toContain('async function loadSelectedMarket()');
    expect(source).not.toMatch(/67,842\.5|3,742\.10|68,214\.0|14\.28K BTC/);
  });
});
