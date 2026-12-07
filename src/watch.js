// src/watch.js — logika watch/alert.
// Cek periodik pakai setInterval, state disimpan di file JSON lokal (data/watches.json).
// Alert terkirim saat harga bergerak >= ambang % dari harga acuan (harga saat watch dibuat).
// Setelah alert terkirim, harga acuan di-reset ke harga saat ini (alert bisa terpicu lagi
// kalau bergerak ambang yang sama dari titik baru).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getQuotes } from './cmc.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STATE_FILE = path.join(__dirname, '..', 'data', 'watches.json');

export function loadWatches() {
  try {
    if (!fs.existsSync(STATE_FILE)) return [];
    return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
  } catch {
    return [];
  }
}

export function saveWatches(watches) {
  fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true });
  fs.writeFileSync(STATE_FILE, JSON.stringify(watches, null, 2));
}

export function addWatch(symbol, threshold) {
  const sym = symbol.toUpperCase();
  const watches = loadWatches();
  const existing = watches.find((w) => w.symbol === sym);
  if (existing) {
    existing.threshold = threshold;
    saveWatches(watches);
    return `Watch ${sym} diperbarui: alert saat bergerak ≥ ${threshold}%.`;
  }
  watches.push({ symbol: sym, threshold, basePrice: null, createdAt: new Date().toISOString() });
  saveWatches(watches);
  return `Watch ${sym} aktif: aku kabari kalau bergerak ≥ ${threshold}% dari harga sekarang.`;
}

export function removeWatch(symbol) {
  const sym = symbol.toUpperCase();
  const watches = loadWatches().filter((w) => w.symbol !== sym);
  saveWatches(watches);
  return `Watch ${sym} dihentikan.`;
}

/**
 * Satu putaran cek semua watch. Mengembalikan daftar pesan alert.
 * Dipanggil periodik oleh startWatcher() atau manual dari CLI.
 */
export async function checkWatches() {
  const watches = loadWatches();
  if (watches.length === 0) return [];
  const symbols = [...new Set(watches.map((w) => w.symbol))];
  const data = await getQuotes(symbols);
  const alerts = [];
  for (const w of watches) {
    const coin = data?.[w.symbol];
    if (!coin) continue;
    const price = coin.quote.USD.price;
    if (w.basePrice === null || w.basePrice === undefined) {
      w.basePrice = price; // harga acuan pertama
      continue;
    }
    const change = ((price - w.basePrice) / w.basePrice) * 100;
    if (Math.abs(change) >= w.threshold) {
      const dir = change >= 0 ? 'NAIK' : 'TURUN';
      alerts.push(
        `ALERT ${w.symbol} ${dir} ${change >= 0 ? '+' : ''}${change.toFixed(2)}% ` +
        `(ambang ${w.threshold}%) — harga sekarang $${Number(price).toLocaleString('en-US', { maximumFractionDigits: 4 })}`
      );
      w.basePrice = price; // reset acuan supaya alert berikutnya dihitung dari titik baru
    }
  }
  saveWatches(watches);
  return alerts;
}

/** Jalankan cek periodik. onAlert(alertText) dipanggil untuk tiap alert. */
export function startWatcher({ intervalMs = 60_000, onAlert = console.log } = {}) {
  const timer = setInterval(async () => {
    try {
      const alerts = await checkWatches();
      for (const a of alerts) onAlert(a);
    } catch (err) {
      console.error('[watch] cek gagal:', err.message);
    }
  }, intervalMs);
  timer.unref?.();
  return timer;
}
