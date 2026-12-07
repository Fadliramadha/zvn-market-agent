// src/agent.js — logika agen: terima teks natural -> panggil CMC -> kembalikan jawaban.
// Urutan parse: (1) command eksplisit /price dst, (2) LLM intent (kalau key UnoRouter ada),
// (3) regex sederhana sebagai fallback. Tanpa LLM pun agen tetap jalan.

import * as cmc from './cmc.js';
import { parseIntentWithLlm, summarizeWithLlm } from './llm.js';

export const HELP_TEXT = [
  'Zvn Market Agent — tanya crypto pakai bahasa sehari-hari, data live dari CoinMarketCap.',
  '',
  'Perintah:',
  '/price <simbol> — harga, 24h %, market cap, volume. Contoh: /price BTC',
  '/top [n] — top coin by market cap. Contoh: /top 5',
  '/movers — top gainers & losers 24h',
  '/market — total market cap + dominasi BTC',
  '/watch <simbol> <ambang%> — alert saat bergerak ≥ ambang. Contoh: /watch PULSE 25',
  '/unwatch <simbol> — berhenti pantau simbol itu',
  '/help — bantuan ini',
  '',
  'Bisa juga tanya natural, contoh: "harga solana berapa?", "coin apa yang paling naik hari ini?", "pantau PULSE kalau naik 25%".',
].join('\n');

function fmtUsd(n) {
  if (n === null || n === undefined) return '-';
  const v = Number(n);
  if (v !== 0 && Math.abs(v) < 0.01) return '$' + v.toPrecision(3);
  return '$' + v.toLocaleString('en-US', { maximumFractionDigits: 2 });
}
function fmtPct(n) {
  if (n === null || n === undefined) return '-';
  const sign = n >= 0 ? '+' : '';
  return `${sign}${Number(n).toFixed(2)}%`;
}
function fmtBig(n) {
  if (n === null || n === undefined) return '-';
  if (n >= 1e12) return '$' + (n / 1e12).toFixed(2) + 'T';
  if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
  if (n >= 1e6) return '$' + (n / 1e6).toFixed(2) + 'M';
  return fmtUsd(n);
}

// --- formatter jawaban ---

export function formatQuote(symbol, data) {
  const coin = data?.[symbol.toUpperCase()];
  if (!coin) return `Simbol ${symbol.toUpperCase()} tidak ditemukan di CoinMarketCap.`;
  const q = coin.quote.USD;
  return [
    `${coin.name} (${coin.symbol})`,
    `Harga: ${fmtUsd(q.price)}`,
    `24h: ${fmtPct(q.percent_change_24h)} | 7d: ${fmtPct(q.percent_change_7d)}`,
    `Market cap: ${fmtBig(q.market_cap)}`,
    `Volume 24h: ${fmtBig(q.volume_24h)}`,
  ].join('\n');
}

export function formatTop(coins) {
  return ['Top coin by market cap:', ...coins.map((c, i) => {
    const q = c.quote.USD;
    return `${i + 1}. ${c.name} (${c.symbol}) — ${fmtUsd(q.price)} (${fmtPct(q.percent_change_24h)}) — MC ${fmtBig(q.market_cap)}`;
  })].join('\n');
}

export function formatMovers({ gainers, losers }) {
  const g = gainers.map((c) => `  ▲ ${c.symbol} ${fmtPct(c.quote.USD.percent_change_24h)} — ${fmtUsd(c.quote.USD.price)}`);
  const l = losers.map((c) => `  ▼ ${c.symbol} ${fmtPct(c.quote.USD.percent_change_24h)} — ${fmtUsd(c.quote.USD.price)}`);
  return ['Top gainers 24h:', ...g, '', 'Top losers 24h:', ...l].join('\n');
}

export function formatMarket(data) {
  const q = data.quote.USD;
  return [
    'Kondisi pasar (CoinMarketCap):',
    `Total market cap: ${fmtBig(q.total_market_cap)}`,
    `Volume 24h: ${fmtBig(q.total_volume_24h)}`,
    `Dominasi BTC: ${Number(data.btc_dominance).toFixed(1)}% | ETH: ${Number(data.eth_dominance).toFixed(1)}%`,
  ].join('\n');
}

// --- parser regex (fallback, tanpa LLM) ---

function parseWithRegex(text) {
  const t = text.trim();
  let m;
  if ((m = t.match(/^\/(?:price|harga)\s+([A-Za-z0-9]{2,10})$/i))) return { intent: 'price', symbol: m[1] };
  if ((m = t.match(/^\/(?:top|teratas)(?:\s+(\d{1,2}))?$/i))) return { intent: 'top', limit: Number(m[1]) || 10 };
  if (/^\/(?:movers|gainers|naik|turun)/i.test(t)) return { intent: 'movers', limit: 10 };
  if (/^\/(?:market|pasar)/i.test(t)) return { intent: 'market' };
  if ((m = t.match(/^\/(?:watch|pantau)\s+([A-Za-z0-9]{2,10})\s+(\d+(?:\.\d+)?)/i))) return { intent: 'watch', symbol: m[1], threshold: Number(m[2]) };
  if ((m = t.match(/^\/(?:unwatch|berhenti)\s+([A-Za-z0-9]{2,10})$/i))) return { intent: 'unwatch', symbol: m[1] };
  if (/^\/help/i.test(t)) return { intent: 'help' };
  if ((m = t.match(/harga\s+([A-Za-z0-9]{2,10})/i)) || (m = t.match(/([A-Za-z0-9]{2,10})\s+(?:berapa|harganya)/i))) return { intent: 'price', symbol: m[1] };
  if (/paling naik|gainers|naik hari ini|top gainers/i.test(t)) return { intent: 'movers', limit: 10 };
  if (/paling turun|losers/i.test(t)) return { intent: 'movers', limit: 10 };
  if (/top\s*(?:coin|10|5)?|coin terbesar|market cap terbesar/i.test(t)) return { intent: 'top', limit: 10 };
  if (/kondisi pasar|total market cap|dominasi (?:btc|bitcoin)|pasar (?:crypto|kripto)/i.test(t)) return { intent: 'market' };
  if ((m = t.match(/pantau\s+([A-Za-z0-9]{2,10})(?:\s+(?:kalau|jika|bila))?\s*(?:naik|turun|bergerak)?\s*(\d+(?:\.\d+)?)\s*%/i))) return { intent: 'watch', symbol: m[1], threshold: Number(m[2]) };
  return { intent: 'unknown' };
}

// --- eksekusi intent ---

/**
 * Jalankan intent. onWatch/onUnwatch adalah callback dari pemanggil
 * (bot.js / cli.js) karena penyimpanan watch hidup di watch.js.
 */
export async function runIntent(intent, { onWatch, onUnwatch } = {}) {
  switch (intent.intent) {
    case 'price': {
      const data = await cmc.getQuotes(intent.symbol);
      return formatQuote(intent.symbol, data);
    }
    case 'top': {
      const coins = await cmc.getTop(intent.limit || 10);
      return formatTop(coins);
    }
    case 'movers': {
      const mv = await cmc.getMovers(intent.limit || 10);
      return formatMovers(mv);
    }
    case 'market': {
      const data = await cmc.getGlobalMetrics();
      return formatMarket(data);
    }
    case 'watch': {
      if (!onWatch) return 'Fitur watch tidak tersedia di mode ini.';
      return onWatch(intent.symbol.toUpperCase(), intent.threshold);
    }
    case 'unwatch': {
      if (!onUnwatch) return 'Fitur unwatch tidak tersedia di mode ini.';
      return onUnwatch(intent.symbol.toUpperCase());
    }
    case 'help':
      return HELP_TEXT;
    default:
      return 'Maaf, aku belum paham. Coba /help untuk daftar perintah, atau tanya contoh: "harga BTC berapa?"';
  }
}

/** Entry point utama: teks mentah -> jawaban. */
export async function handleMessage(text, callbacks = {}) {
  const clean = (text || '').trim();
  if (!clean) return 'Kirim pertanyaan atau perintah, contoh: /price BTC';
  // 1) Command eksplisit / regex dulu (cepat, tanpa biaya LLM).
  let intent = parseWithRegex(clean);
  // 2) Kalau regex tidak paham, coba LLM (kalau tersedia).
  if (intent.intent === 'unknown') {
    const llmIntent = await parseIntentWithLlm(clean);
    if (llmIntent && llmIntent.intent && llmIntent.intent !== 'unknown') intent = llmIntent;
  }
  if (intent.intent === 'unknown') return 'Maaf, aku belum paham. Coba /help untuk daftar perintah.';
  try {
    const answer = await runIntent(intent, callbacks);
    // 3) Opsional: LLM merangkum ulang jawaban mentah jadi bahasa natural.
    // Hanya untuk intent data (price/top/movers/market), dan hanya kalau LLM tersedia.
    if (['price', 'top', 'movers', 'market'].includes(intent.intent)) {
      const summary = await summarizeWithLlm(clean, answer);
      if (summary) return summary;
    }
    return answer;
  } catch (err) {
    return `Gagal ambil data: ${err.message}`;
  }
}
