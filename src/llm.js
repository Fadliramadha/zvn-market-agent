// src/llm.js — hook LLM via UnoRouter (OpenAI-compatible chat completions).
// Model default: model FREE (bisa diganti lewat env UNO_ROUTER_MODEL).
// JANGAN hardcode API key di sini — key hanya dari env UNO_ROUTER_API_KEY.
// Tanpa key: fungsi mengembalikan null dan agen jatuh ke parser regex (src/agent.js).

const ENDPOINT = 'https://api.unorouter.com/v1/chat/completions';

export function llmAvailable() {
  return Boolean(process.env.UNO_ROUTER_API_KEY);
}

export function llmModel() {
  return process.env.UNO_ROUTER_MODEL || 'Nous step-3.7-flash:free';
}

/**
 * Ubah pertanyaan bahasa natural menjadi intent terstruktur.
 * Return: { intent, symbol?, limit?, threshold? } atau null kalau LLM tidak tersedia/gagal.
 * intent: 'price' | 'top' | 'movers' | 'market' | 'watch' | 'unknown'
 */
export async function parseIntentWithLlm(text) {
  const key = process.env.UNO_ROUTER_API_KEY;
  if (!key) return null;
  const model = llmModel();
  const system = [
    'Kamu parser intent untuk agen crypto. Jawab HANYA JSON valid, tanpa teks lain.',
    'Format: {"intent":"price|top|movers|market|watch|unknown","symbol":"BTC","limit":10,"threshold":25}',
    'price: user tanya harga satu coin. symbol = ticker huruf besar.',
    'top: user minta daftar coin terbesar. limit default 10.',
    'movers: user minta gainers/losers / coin paling naik/turun. limit default 10.',
    'market: user tanya kondisi pasar keseluruhan (total market cap, dominasi BTC).',
    'watch: user minta pantau/alert coin saat bergerak sekian persen. threshold = angka persen.',
    'unknown: selain itu.',
  ].join('\n');
  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: text },
        ],
        temperature: 0,
      }),
    });
    if (!res.ok) return null;
    const json = await res.json();
    const raw = json?.choices?.[0]?.message?.content;
    if (!raw) return null;
    return JSON.parse(raw.trim().replace(/^```json\n?/, '').replace(/\n?```$/, ''));
  } catch {
    return null; // LLM gagal -> caller fallback ke regex
  }
}

/** Rangkum data CMC mentah menjadi jawaban bahasa Indonesia yang singkat. */
export async function summarizeWithLlm(question, dataText) {
  const key = process.env.UNO_ROUTER_API_KEY;
  if (!key) return null;
  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model: llmModel(),
        messages: [
          { role: 'system', content: 'Kamu asisten crypto. Jawab singkat Bahasa Indonesia, pakai angka dari data yang diberikan, jangan mengarang harga. Maksimal 5 kalimat.' },
          { role: 'user', content: `Pertanyaan: ${question}\nData CoinMarketCap:\n${dataText}` },
        ],
        temperature: 0.3,
      }),
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.choices?.[0]?.message?.content?.trim() || null;
  } catch {
    return null;
  }
}
