// src/bot.js — bot Telegram (node-telegram-bot-api, polling).
// Jalankan: npm start  (butuh TELEGRAM_BOT_TOKEN + CMC_API_KEY di .env)

import TelegramBot from 'node-telegram-bot-api';
import { handleMessage, HELP_TEXT } from './agent.js';
import { addWatch, removeWatch, startWatcher } from './watch.js';

const token = process.env.TELEGRAM_BOT_TOKEN;
if (!token) {
  console.error('TELEGRAM_BOT_TOKEN belum diisi di .env. Bot tidak bisa jalan. Coba CLI: npm run cli');
  process.exit(1);
}
if (!process.env.CMC_API_KEY) {
  console.error('CMC_API_KEY belum diisi di .env. Lihat API-KEY-STEPS.md.');
  process.exit(1);
}

const bot = new TelegramBot(token, { polling: true });
console.log('Zvn Market Agent (Telegram) jalan. Kirim /help untuk mulai.');

// Watcher global: cek tiap 60 detik, kirim alert ke semua chat yang punya watch aktif.
// (Sederhana untuk hackathon: alert dikirim ke chat yang terakhir memanggil /watch.
//  Untuk produksi, simpan chatId per watch di data/watches.json.)
const alertChats = new Set();
startWatcher({
  intervalMs: 60_000,
  onAlert: (text) => {
    for (const chatId of alertChats) {
      bot.sendMessage(chatId, text).catch((e) => console.error('[bot] alert gagal:', e.message));
    }
  },
});

bot.onText(/\/start/, (msg) => {
  bot.sendMessage(msg.chat.id, HELP_TEXT);
});

bot.on('message', async (msg) => {
  if (!msg.text || msg.text.startsWith('/start')) return;
  const chatId = msg.chat.id;
  try {
    const answer = await handleMessage(msg.text, {
      onWatch: (symbol, threshold) => {
        alertChats.add(chatId);
        return addWatch(symbol, threshold);
      },
      onUnwatch: (symbol) => removeWatch(symbol),
    });
    await bot.sendMessage(chatId, answer);
  } catch (err) {
    await bot.sendMessage(chatId, `Terjadi kesalahan: ${err.message}`);
  }
});

bot.on('polling_error', (err) => console.error('[bot] polling error:', err.message));
