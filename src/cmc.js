// src/cmc.js — client CoinMarketCap API (v2).
// Pakai fetch bawaan Node 20+ (tanpa dep HTTP tambahan).
// Key dibaca dari env CMC_API_KEY. Tanpa key: error jelas, bukan crash misterius.

const BASE_URL = 'https://pro-api.coinmarketcap.com';

function getApiKey() {
  const key = process.env.CMC_API_KEY;
  if (!key) {
    throw new Error(
      'CMC_API_KEY belum diisi. Salin .env.example menjadi .env dan isi CMC_API_KEY. ' +
      'Cara dapat key gratis: lihat API-KEY-STEPS.md.'
    );
  }
  return key;
}

async function request(path, params = {}) {
  const key = getApiKey();
  const url = new URL(BASE_URL + path);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
  }
  const res = await fetch(url, {
    headers: { 'X-CMC_PRO_API_KEY': key, Accept: 'application/json' },
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`CMC API ${res.status} ${path}: ${body.slice(0, 300)}`);
  }
  const json = await res.json();
  if (json.status && json.status.error_code !== 0) {
    throw new Error(`CMC API error ${json.status.error_code}: ${json.status.error_message}`);
  }
  return json.data;
}

/** Harga + 24h % + market cap + volume satu/beberapa simbol. */
export async function getQuotes(symbols) {
  const list = Array.isArray(symbols) ? symbols : [symbols];
  return request('/v2/cryptocurrency/quotes/latest', {
    symbol: list.map((s) => s.toUpperCase()).join(','),
  });
}

/** Top N coin by market cap (default 10). */
export async function getTop(limit = 10) {
  return request('/v2/cryptocurrency/listings/latest', {
    limit, sort: 'market_cap', sort_dir: 'desc', convert: 'USD',
  });
}

/** Gainers & losers 24h (dari listings, sort by percent_change_24h). */
export async function getMovers(limit = 10) {
  const coins = await request('/v2/cryptocurrency/listings/latest', {
    limit: 100, sort: 'percent_change_24h', sort_dir: 'desc', convert: 'USD',
  });
  const sorted = [...coins].sort((a, b) => b.quote.USD.percent_change_24h - a.quote.USD.percent_change_24h);
  return {
    gainers: sorted.slice(0, limit),
    losers: sorted.slice(-limit).reverse(),
  };
}

/** Total market cap, BTC dominance, dll. */
export async function getGlobalMetrics() {
  return request('/v2/global-metrics/quotes/latest', { convert: 'USD' });
}

/** Info/metadata satu simbol (logo, deskripsi, website, dll). */
export async function getInfo(symbol) {
  return request('/v2/cryptocurrency/info', { symbol: symbol.toUpperCase() });
}

/** OHLCV historis satu simbol (untuk konteks tren, mis. 7 hari terakhir). */
export async function getHistorical(symbol, { count = 7, interval = 'daily' } = {}) {
  return request('/v2/cryptocurrency/ohlcv/historical', {
    symbol: symbol.toUpperCase(), count, interval, convert: 'USD',
  });
}

/** Market pairs (exchange mana yang perdagangkan simbol ini). */
export async function getMarketPairs(symbol, limit = 10) {
  return request('/v2/cryptocurrency/market-pairs/latest', {
    symbol: symbol.toUpperCase(), limit, convert: 'USD',
  });
}

/** Price performance stats (1h/24h/7d/30d/90d/1y) satu/beberapa simbol. */
export async function getPricePerformance(symbols) {
  const list = Array.isArray(symbols) ? symbols : [symbols];
  return request('/v2/cryptocurrency/price-performance-stats/latest', {
    symbol: list.map((s) => s.toUpperCase()).join(','),
  });
}
