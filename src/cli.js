// src/cli.js — CLI interaktif, fitur sama dengan bot Telegram tanpa Telegram.
// Jalankan: npm run cli  (butuh CMC_API_KEY di .env; UNO_ROUTER_API_KEY opsional)

import readline from 'node:readline';
import { handleMessage, HELP_TEXT } from './agent.js';
import { addWatch, removeWatch, startWatcher } from './watch.js';

const IS_LOCAL_PROXY = /^https?:\/\/(127\.0\.0\.1|localhost)(:|\/|$)/.test(process.env.CMC_BASE_URL || '');
if (!process.env.CMC_API_KEY && !IS_LOCAL_PROXY) {
  console.error('CMC_API_KEY belum diisi di .env. Lihat API-KEY-STEPS.md.');
  process.exit(1);
}

console.log('Zvn Market Agent (CLI). Ketik pertanyaan, /help untuk bantuan, "exit" untuk keluar.');

// Watcher: cek tiap 60 detik, alert tampil di terminal.
startWatcher({
  intervalMs: 60_000,
  onAlert: (text) => console.log(`\n${text}\n> `),
});

const rl = readline.createInterface({ input: process.stdin, output: process.stdout, prompt: '> ' });
console.log(HELP_TEXT);
rl.prompt();

rl.on('line', async (line) => {
  const text = line.trim();
  if (text.toLowerCase() === 'exit' || text.toLowerCase() === 'quit') {
    rl.close();
    return;
  }
  const answer = await handleMessage(text, {
    onWatch: (symbol, threshold) => addWatch(symbol, threshold),
    onUnwatch: (symbol) => removeWatch(symbol),
  });
  console.log(answer);
  rl.prompt();
});

rl.on('close', () => {
  console.log('Sampai jumpa.');
  process.exit(0);
});
